use argon2::{
    password_hash::{
        rand_core::OsRng, PasswordHash, PasswordHasher, PasswordVerifier, SaltString,
    },
    Argon2,
};
use chrono::{Duration, Utc};
use rusqlite::{params, OptionalExtension};
use tauri::State;
use uuid::Uuid;

use crate::{
    models::{AuthSessionResponse, SessionInfo, SessionUser, UserRecord},
    state::AppState,
};

// Reglas de seguridad mínimas.
const MAX_FAILED_ATTEMPTS: i64 = 5;
const LOCK_MINUTES: i64 = 15;
const SESSION_TIMEOUT_MINUTES: i64 = 20;

// Genera hash seguro de contraseña usando Argon2.
pub fn hash_password(password: &str) -> Result<String, String> {
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = Argon2::default();

    argon2
        .hash_password(password.as_bytes(), &salt)
        .map(|hash| hash.to_string())
        .map_err(|e| e.to_string())
}

// Verifica password contra el hash guardado.
pub fn verify_password(password: &str, password_hash: &str) -> Result<bool, String> {
    let parsed_hash = PasswordHash::new(password_hash).map_err(|e| e.to_string())?;
    Ok(Argon2::default()
        .verify_password(password.as_bytes(), &parsed_hash)
        .is_ok())
}

// LOGIN
#[tauri::command]
pub fn auth_login(
    username: String,
    password: String,
    state: State<'_, AppState>,
) -> Result<AuthSessionResponse, String> {
    let username = username.trim().to_lowercase();
    let password = password.trim().to_string();

    if username.is_empty() || password.is_empty() {
        return Err("Usuario y contraseña son obligatorios".to_string());
    }

    let conn = state.db.lock().map_err(|_| "No se pudo abrir la base de datos")?;
    let user = load_user_by_username(&conn, &username)?;

    let Some(user) = user else {
        log_audit(
            &conn,
            None,
            "login_failed",
            "auth",
            "user",
            None,
            r#"{"reason":"user_not_found"}"#,
        )?;
        return Err("Credenciales inválidas".to_string());
    };

    if !user.active {
        return Err("Usuario inactivo".to_string());
    }

    if let Some(locked_until) = &user.locked_until {
        if let Ok(dt) = chrono::DateTime::parse_from_rfc3339(locked_until) {
            if dt.with_timezone(&Utc) > Utc::now() {
                return Err("Usuario bloqueado temporalmente".to_string());
            }
        }
    }

    let valid_password = verify_password(&password, &user.password_hash)?;
    if !valid_password {
        register_failed_attempt(&conn, &user)?;
        log_audit(
            &conn,
            Some(user.id),
            "login_failed",
            "auth",
            "user",
            Some(user.id),
            r#"{"reason":"wrong_password"}"#,
        )?;
        return Err("Credenciales inválidas".to_string());
    }

    reset_failed_attempts(&conn, user.id)?;

    let permissions = load_permissions(&conn, user.role_id)?;
    let safe_user = SessionUser {
        id: user.id,
        username: user.username.clone(),
        full_name: user.full_name.clone(),
        role: user.role_code.clone(),
        permissions,
        must_change_password: user.must_change_password,
    };

    let now = Utc::now();
    let session_id = Uuid::new_v4().to_string();
    let session = SessionInfo {
        session_id: session_id.clone(),
        user: safe_user.clone(),
        created_at: now,
        last_activity_at: now,
        expires_at: now + Duration::minutes(SESSION_TIMEOUT_MINUTES),
    };

    drop(conn);

    let mut sessions = state
        .sessions
        .lock()
        .map_err(|_| "No se pudo crear la sesión")?;
    sessions.insert(session_id.clone(), session.clone());
    drop(sessions);

    let conn = state.db.lock().map_err(|_| "No se pudo abrir la base de datos")?;
    log_audit(
        &conn,
        Some(safe_user.id),
        "login_success",
        "auth",
        "user",
        Some(safe_user.id),
        &format!(r#"{{"username":"{}"}}"#, safe_user.username),
    )?;

    Ok(to_auth_response(&session))
}

// Devuelve la sesión actual si sigue viva.
#[tauri::command]
pub fn auth_me(
    session_id: String,
    state: State<'_, AppState>,
) -> Result<AuthSessionResponse, String> {
    let mut sessions = state
        .sessions
        .lock()
        .map_err(|_| "No se pudo leer la sesión")?;

    let session = sessions
        .get_mut(&session_id)
        .ok_or_else(|| "Sesión inválida".to_string())?;

    if session.expires_at < Utc::now() {
        sessions.remove(&session_id);
        return Err("Sesión expirada".to_string());
    }

    // Renueva la sesión por actividad.
    session.last_activity_at = Utc::now();
    session.expires_at = Utc::now() + Duration::minutes(SESSION_TIMEOUT_MINUTES);

    Ok(to_auth_response(session))
}

// LOGOUT
#[tauri::command]
pub fn auth_logout(session_id: String, state: State<'_, AppState>) -> Result<(), String> {
    let removed = {
        let mut sessions = state
            .sessions
            .lock()
            .map_err(|_| "No se pudo cerrar sesión")?;
        sessions.remove(&session_id)
    };

    if let Some(session) = removed {
        let conn = state.db.lock().map_err(|_| "No se pudo abrir la base de datos")?;
        log_audit(
            &conn,
            Some(session.user.id),
            "logout",
            "auth",
            "user",
            Some(session.user.id),
            &format!(r#"{{"username":"{}"}}"#, session.user.username),
        )?;
    }

    Ok(())
}

// CAMBIO DE CONTRASEÑA
#[tauri::command]
pub fn auth_change_password(
    session_id: String,
    current_password: String,
    new_password: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    let session = require_session(&state, &session_id)?;
    let user_id = session.user.id;

    if new_password.trim().len() < 8 {
        return Err("La nueva contraseña debe tener al menos 8 caracteres".to_string());
    }

    let conn = state.db.lock().map_err(|_| "No se pudo abrir la base de datos")?;
    let user = load_user_by_id(&conn, user_id)?
        .ok_or_else(|| "Usuario no encontrado".to_string())?;

    let valid = verify_password(current_password.trim(), &user.password_hash)?;
    if !valid {
        return Err("La contraseña actual no es válida".to_string());
    }

    let new_hash = hash_password(new_password.trim())?;
    let now = Utc::now().to_rfc3339();

    conn.execute(
        r#"
        UPDATE users
        SET password_hash = ?1,
            must_change_password = 0,
            updated_at = ?2
        WHERE id = ?3
        "#,
        params![new_hash, now, user_id],
    )
    .map_err(|e| e.to_string())?;

    log_audit(
        &conn,
        Some(user_id),
        "password_changed",
        "auth",
        "user",
        Some(user_id),
        "{}",
    )?;

    Ok(())
}

// Valida sesión viva.
pub fn require_session(state: &State<'_, AppState>, session_id: &str) -> Result<SessionInfo, String> {
    let mut sessions = state
        .sessions
        .lock()
        .map_err(|_| "No se pudo validar la sesión")?;

    let session = sessions
        .get_mut(session_id)
        .ok_or_else(|| "Sesión inválida".to_string())?;

    if session.expires_at < Utc::now() {
        sessions.remove(session_id);
        return Err("Sesión expirada".to_string());
    }

    session.last_activity_at = Utc::now();
    session.expires_at = Utc::now() + Duration::minutes(SESSION_TIMEOUT_MINUTES);

    Ok(session.clone())
}

// Valida sesión + permiso.
pub fn require_permission(
    state: &State<'_, AppState>,
    session_id: &str,
    permission: &str,
) -> Result<SessionInfo, String> {
    let session = require_session(state, session_id)?;
    if !session.user.permissions.iter().any(|p| p == permission) {
        return Err("No autorizado".to_string());
    }
    Ok(session)
}

// Convierte SessionInfo interna en respuesta segura para frontend.
fn to_auth_response(session: &SessionInfo) -> AuthSessionResponse {
    AuthSessionResponse {
        session_id: session.session_id.clone(),
        user: session.user.clone(),
        expires_at: session.expires_at.to_rfc3339(),
    }
}

// Lee usuario por username.
fn load_user_by_username(
    conn: &rusqlite::Connection,
    username: &str,
) -> Result<Option<UserRecord>, String> {
    conn.query_row(
        r#"
        SELECT
            u.id,
            u.username,
            u.password_hash,
            u.full_name,
            u.active,
            u.role_id,
            r.code,
            u.must_change_password,
            u.failed_login_attempts,
            u.locked_until
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.username = ?1
        "#,
        [username],
        |row| {
            Ok(UserRecord {
                id: row.get(0)?,
                username: row.get(1)?,
                password_hash: row.get(2)?,
                full_name: row.get(3)?,
                active: row.get::<_, i64>(4)? == 1,
                role_id: row.get(5)?,
                role_code: row.get(6)?,
                must_change_password: row.get::<_, i64>(7)? == 1,
                failed_login_attempts: row.get(8)?,
                locked_until: row.get(9)?,
            })
        },
    )
    .optional()
    .map_err(|e| e.to_string())
}

// Lee usuario por id.
fn load_user_by_id(
    conn: &rusqlite::Connection,
    user_id: i64,
) -> Result<Option<UserRecord>, String> {
    conn.query_row(
        r#"
        SELECT
            u.id,
            u.username,
            u.password_hash,
            u.full_name,
            u.active,
            u.role_id,
            r.code,
            u.must_change_password,
            u.failed_login_attempts,
            u.locked_until
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.id = ?1
        "#,
        [user_id],
        |row| {
            Ok(UserRecord {
                id: row.get(0)?,
                username: row.get(1)?,
                password_hash: row.get(2)?,
                full_name: row.get(3)?,
                active: row.get::<_, i64>(4)? == 1,
                role_id: row.get(5)?,
                role_code: row.get(6)?,
                must_change_password: row.get::<_, i64>(7)? == 1,
                failed_login_attempts: row.get(8)?,
                locked_until: row.get(9)?,
            })
        },
    )
    .optional()
    .map_err(|e| e.to_string())
}

// Carga permisos del rol.
fn load_permissions(conn: &rusqlite::Connection, role_id: i64) -> Result<Vec<String>, String> {
    let mut stmt = conn
        .prepare(
            r#"
            SELECT p.code
            FROM permissions p
            INNER JOIN role_permissions rp ON rp.permission_id = p.id
            WHERE rp.role_id = ?1
            ORDER BY p.code
            "#,
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map([role_id], |row| row.get::<_, String>(0))
        .map_err(|e| e.to_string())?;

    let mut permissions = Vec::new();
    for row in rows {
        permissions.push(row.map_err(|e| e.to_string())?);
    }

    Ok(permissions)
}

// Registra intento fallido y bloquea temporalmente si pasa el límite.
fn register_failed_attempt(conn: &rusqlite::Connection, user: &UserRecord) -> Result<(), String> {
    let next_attempts = user.failed_login_attempts + 1;
    let now = Utc::now().to_rfc3339();

    let locked_until = if next_attempts >= MAX_FAILED_ATTEMPTS {
        Some((Utc::now() + Duration::minutes(LOCK_MINUTES)).to_rfc3339())
    } else {
        None
    };

    conn.execute(
        r#"
        UPDATE users
        SET failed_login_attempts = ?1,
            locked_until = ?2,
            updated_at = ?3
        WHERE id = ?4
        "#,
        params![next_attempts, locked_until, now, user.id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

// Limpia intentos fallidos cuando el login fue correcto.
fn reset_failed_attempts(conn: &rusqlite::Connection, user_id: i64) -> Result<(), String> {
    let now = Utc::now().to_rfc3339();
    conn.execute(
        r#"
        UPDATE users
        SET failed_login_attempts = 0,
            locked_until = NULL,
            updated_at = ?1
        WHERE id = ?2
        "#,
        params![now, user_id],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}

// Inserta registro de auditoría.
fn log_audit(
    conn: &rusqlite::Connection,
    user_id: Option<i64>,
    action: &str,
    module: &str,
    entity_type: &str,
    entity_id: Option<i64>,
    details_json: &str,
) -> Result<(), String> {
    conn.execute(
        r#"
        INSERT INTO audit_logs (
            user_id,
            action,
            module,
            entity_type,
            entity_id,
            details_json,
            created_at
        )
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
        "#,
        params![
            user_id,
            action,
            module,
            entity_type,
            entity_id,
            details_json,
            Utc::now().to_rfc3339()
        ],
    )
    .map_err(|e| e.to_string())?;

    Ok(())
}
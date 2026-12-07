use chrono::Utc;
use tauri::State;

use crate::{
    db,
    models::{ProductAdminRow, UpsertProductInput},
    state::AppState,
};

fn require_admin_user_id(state: &State<'_, AppState>, session_id: &str) -> Result<i64, String> {
    let mut sessions = state
        .sessions
        .lock()
        .map_err(|_| "No se pudo acceder a sesiones activas.".to_string())?;

    let session = sessions
        .get_mut(session_id)
        .ok_or_else(|| "La sesión activa ya no es válida.".to_string())?;

    session.last_activity_at = Utc::now();

    if session.user.role != "admin" {
      return Err("Solo un administrador puede gestionar productos.".to_string());
    }

    Ok(session.user.id)
}

#[tauri::command]
pub fn products_list(
    state: State<'_, AppState>,
    session_id: String,
) -> Result<Vec<ProductAdminRow>, String> {
    let _user_id = require_admin_user_id(&state, &session_id)?;

    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo abrir la base de datos.".to_string())?;

    db::products_list(&conn)
}

#[tauri::command]
pub fn products_create(
    state: State<'_, AppState>,
    session_id: String,
    payload: UpsertProductInput,
) -> Result<ProductAdminRow, String> {
    let user_id = require_admin_user_id(&state, &session_id)?;

    let mut conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo abrir la base de datos.".to_string())?;

    db::products_create(&mut conn, user_id, payload)
}

#[tauri::command]
pub fn products_update(
    state: State<'_, AppState>,
    session_id: String,
    product_id: i64,
    payload: UpsertProductInput,
) -> Result<ProductAdminRow, String> {
    let user_id = require_admin_user_id(&state, &session_id)?;

    let mut conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo abrir la base de datos.".to_string())?;

    db::products_update(&mut conn, user_id, product_id, payload)
}

#[tauri::command]
pub fn products_set_active(
    state: State<'_, AppState>,
    session_id: String,
    product_id: i64,
    is_active: bool,
) -> Result<ProductAdminRow, String> {
    let user_id = require_admin_user_id(&state, &session_id)?;

    let mut conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo abrir la base de datos.".to_string())?;

    db::products_set_active(&mut conn, user_id, product_id, is_active)
}
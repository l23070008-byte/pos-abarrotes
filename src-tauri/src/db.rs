use std::{collections::HashMap, fs, path::PathBuf, sync::Mutex};

use chrono::Utc;
use rusqlite::{params, Connection, Row, Transaction, TransactionBehavior};
use tauri::{App, Manager};

use crate::{
    auth::hash_password,
    models::{
        PosProductRow, ProductAdminRow, SaveSaleInput, SaveSaleLineInput, SaveSaleResponse,
        SessionInfo, UpsertProductInput,
    },
    state::AppState,
};

const DB_NAME: &str = "inventra_pos.db";

// =====================================================
// Construcción del estado global
// =====================================================
// Aquí se abre o crea la base SQLite, se corren migraciones
// y se dejan listos los datos base del sistema.
pub fn build_state(app: &App) -> Result<AppState, Box<dyn std::error::Error>> {
    let db_path = resolve_db_path(app)?;

    if let Some(parent) = db_path.parent() {
        fs::create_dir_all(parent)?;
    }

    let conn = Connection::open(&db_path)?;
    conn.execute_batch("PRAGMA foreign_keys = ON;")?;

    migrate(&conn)?;
    seed_roles_permissions(&conn)?;
    seed_admin_user(&conn)?;

    println!("Base de datos conectada en: {}", db_path.display());

    Ok(AppState {
        db: Mutex::new(conn),
        sessions: Mutex::new(HashMap::<String, SessionInfo>::new()),
    })
}

fn resolve_db_path(app: &App) -> Result<PathBuf, Box<dyn std::error::Error>> {
    let base_dir = app.path().app_local_data_dir()?;
    Ok(base_dir.join(DB_NAME))
}

// =====================================================
// Utilidades numéricas
// =====================================================

fn round2(value: f64) -> f64 {
    (value * 100.0).round() / 100.0
}

fn round3(value: f64) -> f64 {
    (value * 1000.0).round() / 1000.0
}

// =====================================================
// Migraciones
// =====================================================
// Crea tablas e índices si todavía no existen.
fn migrate(conn: &Connection) -> Result<(), Box<dyn std::error::Error>> {
    conn.execute_batch(
        r#"
        CREATE TABLE IF NOT EXISTS roles (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            description TEXT
        );

        CREATE TABLE IF NOT EXISTS permissions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            code TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            module TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS role_permissions (
            role_id INTEGER NOT NULL,
            permission_id INTEGER NOT NULL,
            PRIMARY KEY (role_id, permission_id),
            FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
            FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            full_name TEXT NOT NULL,
            active INTEGER NOT NULL DEFAULT 1,
            role_id INTEGER NOT NULL,
            must_change_password INTEGER NOT NULL DEFAULT 0,
            failed_login_attempts INTEGER NOT NULL DEFAULT 0,
            locked_until TEXT NULL,
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (role_id) REFERENCES roles(id)
        );

        CREATE TABLE IF NOT EXISTS audit_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NULL,
            action TEXT NOT NULL,
            module TEXT NOT NULL,
            entity_type TEXT NOT NULL,
            entity_id INTEGER NULL,
            details_json TEXT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            internal_code TEXT NOT NULL UNIQUE,
            barcode TEXT NOT NULL UNIQUE,
            sale_type TEXT NOT NULL CHECK (sale_type IN ('piece', 'weight')),
            display_unit TEXT NOT NULL CHECK (display_unit IN ('pz', 'kg')),
            price REAL NOT NULL DEFAULT 0,
            stock REAL NOT NULL DEFAULT 0,
            is_active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );

        CREATE INDEX IF NOT EXISTS idx_products_active
            ON products(is_active);

        CREATE INDEX IF NOT EXISTS idx_products_name
            ON products(name);

        CREATE INDEX IF NOT EXISTS idx_products_internal_code
            ON products(internal_code);

        CREATE INDEX IF NOT EXISTS idx_products_barcode
            ON products(barcode);

        CREATE TABLE IF NOT EXISTS sales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            folio TEXT NOT NULL UNIQUE,
            user_id INTEGER NOT NULL,
            subtotal REAL NOT NULL,
            total REAL NOT NULL,
            paid REAL NOT NULL,
            change_amount REAL NOT NULL,
            items_count INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE INDEX IF NOT EXISTS idx_sales_user_id
            ON sales(user_id);

        CREATE INDEX IF NOT EXISTS idx_sales_created_at
            ON sales(created_at);

        CREATE TABLE IF NOT EXISTS sale_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            sale_id INTEGER NOT NULL,
            product_id INTEGER NOT NULL,
            product_name TEXT NOT NULL,
            internal_code TEXT NOT NULL,
            barcode TEXT NOT NULL,
            sale_type TEXT NOT NULL,
            display_unit TEXT NOT NULL,
            unit_price REAL NOT NULL,
            quantity REAL NOT NULL,
            line_total REAL NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE,
            FOREIGN KEY (product_id) REFERENCES products(id)
        );

        CREATE INDEX IF NOT EXISTS idx_sale_items_sale_id
            ON sale_items(sale_id);

        CREATE INDEX IF NOT EXISTS idx_sale_items_product_id
            ON sale_items(product_id);

        CREATE TABLE IF NOT EXISTS inventory_movements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            user_id INTEGER NOT NULL,
            movement_type TEXT NOT NULL,
            quantity REAL NOT NULL,
            stock_before REAL NOT NULL,
            stock_after REAL NOT NULL,
            reference_type TEXT NOT NULL,
            reference_id INTEGER NOT NULL,
            notes TEXT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (product_id) REFERENCES products(id),
            FOREIGN KEY (user_id) REFERENCES users(id)
        );

        CREATE INDEX IF NOT EXISTS idx_inventory_movements_product_id
            ON inventory_movements(product_id);

        CREATE INDEX IF NOT EXISTS idx_inventory_movements_reference
            ON inventory_movements(reference_type, reference_id);

        CREATE INDEX IF NOT EXISTS idx_inventory_movements_created_at
            ON inventory_movements(created_at);
        "#,
    )?;

    Ok(())
}

// =====================================================
// Seed inicial
// =====================================================

fn seed_roles_permissions(conn: &Connection) -> Result<(), Box<dyn std::error::Error>> {
    conn.execute(
        "INSERT OR IGNORE INTO roles (code, name, description) VALUES (?1, ?2, ?3)",
        params!["admin", "Administrador", "Acceso total"],
    )?;

    conn.execute(
        "INSERT OR IGNORE INTO roles (code, name, description) VALUES (?1, ?2, ?3)",
        params!["cashier", "Cajero", "Acceso limitado a operación"],
    )?;

    let permissions = vec![
        ("dashboard.view", "Ver dashboard", "dashboard"),
        ("sales.create", "Crear ventas", "sales"),
        ("products.view", "Ver productos", "products"),
        ("products.create", "Crear productos", "products"),
        ("products.update", "Editar productos", "products"),
        ("products.delete", "Eliminar productos", "products"),
        ("inventory.view", "Ver inventario", "inventory"),
        ("inventory.adjust", "Ajustar inventario", "inventory"),
        ("cash.open", "Abrir caja", "cash"),
        ("cash.close", "Cerrar caja", "cash"),
        ("users.manage", "Administrar usuarios", "users"),
        ("settings.update", "Modificar configuración", "settings"),
    ];

    for (code, name, module) in permissions {
        conn.execute(
            "INSERT OR IGNORE INTO permissions (code, name, module) VALUES (?1, ?2, ?3)",
            params![code, name, module],
        )?;
    }

    conn.execute_batch(
        r#"
        INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
        SELECT r.id, p.id
        FROM roles r
        CROSS JOIN permissions p
        WHERE r.code = 'admin';
        "#,
    )?;

    conn.execute_batch(
        r#"
        INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
        SELECT r.id, p.id
        FROM roles r
        JOIN permissions p
          ON p.code IN (
            'dashboard.view',
            'sales.create',
            'products.view',
            'inventory.view',
            'cash.open'
          )
        WHERE r.code = 'cashier';
        "#,
    )?;

    Ok(())
}

fn seed_admin_user(conn: &Connection) -> Result<(), Box<dyn std::error::Error>> {
    let user_count: i64 = conn.query_row("SELECT COUNT(*) FROM users", [], |row| row.get(0))?;

    if user_count > 0 {
        return Ok(());
    }

    let now = Utc::now().to_rfc3339();
    let password_hash = hash_password("Admin123*")
        .map_err(|e| format!("No se pudo hashear usuario inicial: {e}"))?;

    conn.execute(
        r#"
        INSERT INTO users (
            username,
            password_hash,
            full_name,
            active,
            role_id,
            must_change_password,
            failed_login_attempts,
            locked_until,
            created_at,
            updated_at
        )
        VALUES (
            ?1,
            ?2,
            ?3,
            1,
            (SELECT id FROM roles WHERE code = 'admin'),
            1,
            0,
            NULL,
            ?4,
            ?4
        )
        "#,
        params!["admin", password_hash, "Administrador Inicial", now],
    )?;

    Ok(())
}

// =====================================================
// Catálogo POS
// =====================================================

fn map_pos_product_row(row: &Row<'_>) -> rusqlite::Result<PosProductRow> {
    Ok(PosProductRow {
        id: row.get::<_, String>(0)?,
        name: row.get::<_, String>(1)?,
        internal_code: row.get::<_, String>(2)?,
        barcode: row.get::<_, String>(3)?,
        sale_type: row.get::<_, String>(4)?,
        display_unit: row.get::<_, String>(5)?,
        price: row.get::<_, f64>(6)?,
        stock: row.get::<_, f64>(7)?,
        is_active: row.get::<_, bool>(8)?,
    })
}

pub fn get_active_pos_products(conn: &Connection) -> Result<Vec<PosProductRow>, String> {
    let mut statement = conn
        .prepare(
            r#"
            SELECT
                CAST(id AS TEXT) AS id,
                name,
                COALESCE(internal_code, '') AS internal_code,
                COALESCE(barcode, '') AS barcode,
                CASE
                    WHEN sale_type = 'weight' THEN 'weight'
                    ELSE 'piece'
                END AS sale_type,
                CASE
                    WHEN display_unit = 'kg' THEN 'kg'
                    ELSE 'pz'
                END AS display_unit,
                ROUND(COALESCE(price, 0), 2) AS price,
                ROUND(COALESCE(stock, 0), 3) AS stock,
                CASE
                    WHEN COALESCE(is_active, 1) = 1 THEN 1
                    ELSE 0
                END AS is_active
            FROM products
            WHERE COALESCE(is_active, 1) = 1
            ORDER BY name COLLATE NOCASE ASC
            "#,
        )
        .map_err(|error| format!("No se pudo preparar la consulta del catálogo POS: {error}"))?;

    let rows = statement
        .query_map([], map_pos_product_row)
        .map_err(|error| format!("No se pudieron consultar productos activos: {error}"))?;

    let mut products = Vec::new();

    for row_result in rows {
        let product =
            row_result.map_err(|error| format!("No se pudo leer una fila del catálogo POS: {error}"))?;
        products.push(product);
    }

    Ok(products)
}

// =====================================================
// Productos admin
// =====================================================

#[derive(Debug, Clone)]
struct ValidatedProductInput {
    name: String,
    internal_code: String,
    barcode: String,
    sale_type: String,
    display_unit: String,
    price: f64,
    stock: f64,
    is_active: bool,
}

fn map_product_admin_row(row: &Row<'_>) -> rusqlite::Result<ProductAdminRow> {
    Ok(ProductAdminRow {
        id: row.get(0)?,
        name: row.get(1)?,
        internal_code: row.get(2)?,
        barcode: row.get(3)?,
        sale_type: row.get(4)?,
        display_unit: row.get(5)?,
        price: row.get(6)?,
        stock: row.get(7)?,
        is_active: row.get(8)?,
        created_at: row.get(9)?,
        updated_at: row.get(10)?,
    })
}

fn normalize_piece_or_weight(value: &str) -> Result<String, String> {
    match value.trim().to_lowercase().as_str() {
        "piece" => Ok("piece".to_string()),
        "weight" => Ok("weight".to_string()),
        _ => Err("El tipo de venta debe ser 'piece' o 'weight'.".to_string()),
    }
}

fn normalize_display_unit(value: &str) -> Result<String, String> {
    match value.trim().to_lowercase().as_str() {
        "pz" => Ok("pz".to_string()),
        "kg" => Ok("kg".to_string()),
        _ => Err("La unidad debe ser 'pz' o 'kg'.".to_string()),
    }
}

fn validate_product_payload(payload: UpsertProductInput) -> Result<ValidatedProductInput, String> {
    let name = payload.name.trim().to_string();
    let internal_code = payload.internal_code.trim().to_uppercase();
    let barcode = payload.barcode.trim().to_string();
    let sale_type = normalize_piece_or_weight(&payload.sale_type)?;
    let display_unit = normalize_display_unit(&payload.display_unit)?;

    if name.is_empty() {
        return Err("El nombre del producto es obligatorio.".to_string());
    }

    if internal_code.is_empty() {
        return Err("La clave interna es obligatoria.".to_string());
    }

    if barcode.is_empty() {
        return Err("El código de barras es obligatorio.".to_string());
    }

    if payload.price < 0.0 {
        return Err("El precio no puede ser negativo.".to_string());
    }

    if payload.stock < 0.0 {
        return Err("El stock no puede ser negativo.".to_string());
    }

    if sale_type == "piece" && display_unit != "pz" {
        return Err("Los productos por pieza deben usar unidad 'pz'.".to_string());
    }

    if sale_type == "weight" && display_unit != "kg" {
        return Err("Los productos por peso deben usar unidad 'kg'.".to_string());
    }

    let stock = if sale_type == "weight" {
        round3(payload.stock)
    } else {
        payload.stock.round()
    };

    Ok(ValidatedProductInput {
        name,
        internal_code,
        barcode,
        sale_type,
        display_unit,
        price: round2(payload.price),
        stock,
        is_active: payload.is_active,
    })
}

// =====================================================
// Validación de duplicados
// =====================================================
// AQUÍ ESTABA EL ERROR.
//
// Antes se usaba `params![...]` adentro de un `match` pasado directo
// a `query_row`, y Rust se quejaba porque esos temporales morían antes
// de tiempo.
//
// La solución simple y estable es separar los dos casos:
// - cuando estamos creando (None)
// - cuando estamos editando (Some(product_id))
fn ensure_unique_product_fields(
    tx: &Transaction<'_>,
    internal_code: &str,
    barcode: &str,
    exclude_product_id: Option<i64>,
) -> Result<(), String> {
    let internal_code_count: i64 = if let Some(product_id) = exclude_product_id {
        tx.query_row(
            "SELECT COUNT(*) FROM products WHERE internal_code = ?1 AND id <> ?2",
            params![internal_code, product_id],
            |row| row.get(0),
        )
        .map_err(|error| format!("No se pudo validar clave interna: {error}"))?
    } else {
        tx.query_row(
            "SELECT COUNT(*) FROM products WHERE internal_code = ?1",
            params![internal_code],
            |row| row.get(0),
        )
        .map_err(|error| format!("No se pudo validar clave interna: {error}"))?
    };

    if internal_code_count > 0 {
        return Err("La clave interna ya existe en otro producto.".to_string());
    }

    let barcode_count: i64 = if let Some(product_id) = exclude_product_id {
        tx.query_row(
            "SELECT COUNT(*) FROM products WHERE barcode = ?1 AND id <> ?2",
            params![barcode, product_id],
            |row| row.get(0),
        )
        .map_err(|error| format!("No se pudo validar código de barras: {error}"))?
    } else {
        tx.query_row(
            "SELECT COUNT(*) FROM products WHERE barcode = ?1",
            params![barcode],
            |row| row.get(0),
        )
        .map_err(|error| format!("No se pudo validar código de barras: {error}"))?
    };

    if barcode_count > 0 {
        return Err("El código de barras ya existe en otro producto.".to_string());
    }

    Ok(())
}

fn get_product_admin_by_id_from_tx(
    tx: &Transaction<'_>,
    product_id: i64,
) -> Result<ProductAdminRow, String> {
    tx.query_row(
        r#"
        SELECT
            id,
            name,
            internal_code,
            barcode,
            sale_type,
            display_unit,
            price,
            stock,
            is_active,
            created_at,
            updated_at
        FROM products
        WHERE id = ?1
        "#,
        params![product_id],
        map_product_admin_row,
    )
    .map_err(|_| format!("No existe el producto con id {}.", product_id))
}

pub fn products_list(conn: &Connection) -> Result<Vec<ProductAdminRow>, String> {
    let mut statement = conn
        .prepare(
            r#"
            SELECT
                id,
                name,
                internal_code,
                barcode,
                sale_type,
                display_unit,
                ROUND(price, 2) AS price,
                ROUND(stock, 3) AS stock,
                is_active,
                created_at,
                updated_at
            FROM products
            ORDER BY is_active DESC, name COLLATE NOCASE ASC
            "#,
        )
        .map_err(|error| format!("No se pudo preparar la lista de productos: {error}"))?;

    let rows = statement
        .query_map([], map_product_admin_row)
        .map_err(|error| format!("No se pudieron consultar productos: {error}"))?;

    let mut products = Vec::new();

    for row_result in rows {
        let product =
            row_result.map_err(|error| format!("No se pudo leer una fila de productos: {error}"))?;
        products.push(product);
    }

    Ok(products)
}

pub fn products_create(
    conn: &mut Connection,
    user_id: i64,
    payload: UpsertProductInput,
) -> Result<ProductAdminRow, String> {
    let payload = validate_product_payload(payload)?;
    let now = Utc::now().to_rfc3339();

    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(|error| format!("No se pudo abrir transacción de productos: {error}"))?;

    ensure_unique_product_fields(&tx, &payload.internal_code, &payload.barcode, None)?;

    tx.execute(
        r#"
        INSERT INTO products (
            name,
            internal_code,
            barcode,
            sale_type,
            display_unit,
            price,
            stock,
            is_active,
            created_at,
            updated_at
        )
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?9)
        "#,
        params![
            payload.name,
            payload.internal_code,
            payload.barcode,
            payload.sale_type,
            payload.display_unit,
            payload.price,
            payload.stock,
            payload.is_active,
            now
        ],
    )
    .map_err(|error| format!("No se pudo crear el producto: {error}"))?;

    let product_id = tx.last_insert_rowid();

    tx.execute(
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
        VALUES (?1, 'product_created', 'products', 'product', ?2, NULL, ?3)
        "#,
        params![user_id, product_id, now],
    )
    .map_err(|error| format!("No se pudo registrar auditoría de producto: {error}"))?;

    let product = get_product_admin_by_id_from_tx(&tx, product_id)?;
    tx.commit()
        .map_err(|error| format!("No se pudo confirmar creación de producto: {error}"))?;

    Ok(product)
}

pub fn products_update(
    conn: &mut Connection,
    user_id: i64,
    product_id: i64,
    payload: UpsertProductInput,
) -> Result<ProductAdminRow, String> {
    let payload = validate_product_payload(payload)?;
    let now = Utc::now().to_rfc3339();

    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(|error| format!("No se pudo abrir transacción de productos: {error}"))?;

    // Primero valida que el producto exista.
    let _existing = get_product_admin_by_id_from_tx(&tx, product_id)?;

    // Luego valida duplicados excluyendo el mismo registro que se está editando.
    ensure_unique_product_fields(&tx, &payload.internal_code, &payload.barcode, Some(product_id))?;

    tx.execute(
        r#"
        UPDATE products
        SET
            name = ?1,
            internal_code = ?2,
            barcode = ?3,
            sale_type = ?4,
            display_unit = ?5,
            price = ?6,
            stock = ?7,
            is_active = ?8,
            updated_at = ?9
        WHERE id = ?10
        "#,
        params![
            payload.name,
            payload.internal_code,
            payload.barcode,
            payload.sale_type,
            payload.display_unit,
            payload.price,
            payload.stock,
            payload.is_active,
            now,
            product_id
        ],
    )
    .map_err(|error| format!("No se pudo actualizar el producto: {error}"))?;

    tx.execute(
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
        VALUES (?1, 'product_updated', 'products', 'product', ?2, NULL, ?3)
        "#,
        params![user_id, product_id, now],
    )
    .map_err(|error| format!("No se pudo registrar auditoría de actualización: {error}"))?;

    let product = get_product_admin_by_id_from_tx(&tx, product_id)?;
    tx.commit()
        .map_err(|error| format!("No se pudo confirmar actualización de producto: {error}"))?;

    Ok(product)
}

pub fn products_set_active(
    conn: &mut Connection,
    user_id: i64,
    product_id: i64,
    is_active: bool,
) -> Result<ProductAdminRow, String> {
    let now = Utc::now().to_rfc3339();

    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(|error| format!("No se pudo abrir transacción de productos: {error}"))?;

    let _existing = get_product_admin_by_id_from_tx(&tx, product_id)?;

    tx.execute(
        r#"
        UPDATE products
        SET
            is_active = ?1,
            updated_at = ?2
        WHERE id = ?3
        "#,
        params![is_active, now, product_id],
    )
    .map_err(|error| format!("No se pudo cambiar el estado del producto: {error}"))?;

    let action = if is_active {
        "product_activated"
    } else {
        "product_deactivated"
    };

    tx.execute(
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
        VALUES (?1, ?2, 'products', 'product', ?3, NULL, ?4)
        "#,
        params![user_id, action, product_id, now],
    )
    .map_err(|error| format!("No se pudo registrar auditoría de estado: {error}"))?;

    let product = get_product_admin_by_id_from_tx(&tx, product_id)?;
    tx.commit()
        .map_err(|error| format!("No se pudo confirmar cambio de estado: {error}"))?;

    Ok(product)
}

// =====================================================
// Venta real + inventario
// =====================================================

#[derive(Debug, Clone)]
struct ProductSnapshot {
    id: i64,
    name: String,
    internal_code: String,
    barcode: String,
    sale_type: String,
    display_unit: String,
    stock: f64,
    is_active: bool,
}

fn build_sale_folio() -> String {
    let now = Utc::now();
    format!("VT-{}", now.format("%Y%m%d-%H%M%S-%3f"))
}

fn calculate_line_total(line: &SaveSaleLineInput) -> f64 {
    round2(line.price * line.quantity)
}

fn normalize_sale_quantity(sale_type: &str, raw_quantity: f64) -> f64 {
    if sale_type == "weight" {
        round3(raw_quantity)
    } else {
        raw_quantity.round()
    }
}

fn format_quantity_for_message(sale_type: &str, quantity: f64) -> String {
    if sale_type == "weight" {
        format!("{:.3} kg", round3(quantity))
    } else {
        format!("{} pz", quantity.round() as i64)
    }
}

fn get_product_snapshot(tx: &Transaction<'_>, product_id: i64) -> Result<ProductSnapshot, String> {
    tx.query_row(
        r#"
        SELECT
            id,
            name,
            internal_code,
            barcode,
            sale_type,
            display_unit,
            stock,
            is_active
        FROM products
        WHERE id = ?1
        "#,
        params![product_id],
        |row| {
            Ok(ProductSnapshot {
                id: row.get(0)?,
                name: row.get(1)?,
                internal_code: row.get(2)?,
                barcode: row.get(3)?,
                sale_type: row.get(4)?,
                display_unit: row.get(5)?,
                stock: row.get(6)?,
                is_active: row.get::<_, bool>(7)?,
            })
        },
    )
    .map_err(|_| format!("No existe el producto con id {}.", product_id))
}

fn validate_sale_item_against_stock(
    tx: &Transaction<'_>,
    item: &SaveSaleLineInput,
) -> Result<(ProductSnapshot, f64), String> {
    let product_id = item
        .product_id
        .parse::<i64>()
        .map_err(|_| format!("El id del producto '{}' no es válido.", item.name))?;

    let snapshot = get_product_snapshot(tx, product_id)?;

    if !snapshot.is_active {
        return Err(format!(
            "El producto '{}' está inactivo y no puede venderse.",
            snapshot.name
        ));
    }

    if snapshot.sale_type != item.sale_type {
        return Err(format!(
            "El tipo de venta del producto '{}' no coincide con el catálogo real.",
            snapshot.name
        ));
    }

    let quantity = normalize_sale_quantity(&snapshot.sale_type, item.quantity);

    if quantity <= 0.0 {
        return Err(format!(
            "La cantidad del producto '{}' debe ser mayor que 0.",
            snapshot.name
        ));
    }

    let available_stock = if snapshot.sale_type == "weight" {
        round3(snapshot.stock)
    } else {
        snapshot.stock.round()
    };

    if quantity > available_stock {
        return Err(format!(
            "Stock insuficiente para '{}'. Disponible: {}. Solicitado: {}.",
            snapshot.name,
            format_quantity_for_message(&snapshot.sale_type, available_stock),
            format_quantity_for_message(&snapshot.sale_type, quantity)
        ));
    }

    Ok((snapshot, quantity))
}

pub fn create_sale(
    conn: &mut Connection,
    user_id: i64,
    payload: SaveSaleInput,
) -> Result<SaveSaleResponse, String> {
    if payload.items.is_empty() {
        return Err("No se puede guardar una venta vacía.".to_string());
    }

    let paid = round2(payload.paid);

    if paid <= 0.0 {
        return Err("El efectivo recibido debe ser mayor que 0.".to_string());
    }

    let tx = conn
        .transaction_with_behavior(TransactionBehavior::Immediate)
        .map_err(|error| format!("No se pudo abrir la transacción de venta: {error}"))?;

    let mut validated_items: Vec<(ProductSnapshot, SaveSaleLineInput, f64)> = Vec::new();
    let mut subtotal = 0.0_f64;

    for item in &payload.items {
        if item.price < 0.0 {
            return Err(format!(
                "El precio del producto '{}' no puede ser negativo.",
                item.name
            ));
        }

        let (snapshot, quantity) = validate_sale_item_against_stock(&tx, item)?;
        let safe_line = SaveSaleLineInput {
            product_id: item.product_id.clone(),
            name: snapshot.name.clone(),
            internal_code: snapshot.internal_code.clone(),
            barcode: snapshot.barcode.clone(),
            sale_type: snapshot.sale_type.clone(),
            display_unit: snapshot.display_unit.clone(),
            price: round2(item.price),
            quantity,
        };

        subtotal += calculate_line_total(&safe_line);
        validated_items.push((snapshot, safe_line, quantity));
    }

    subtotal = round2(subtotal);
    let total = subtotal;

    if paid < total {
        return Err("El efectivo recibido no cubre el total de la venta.".to_string());
    }

    let change_amount = round2(paid - total);
    let items_count = validated_items.len();
    let created_at = Utc::now().to_rfc3339();
    let folio = build_sale_folio();

    tx.execute(
        r#"
        INSERT INTO sales (
            folio,
            user_id,
            subtotal,
            total,
            paid,
            change_amount,
            items_count,
            created_at
        )
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
        "#,
        params![
            folio,
            user_id,
            subtotal,
            total,
            paid,
            change_amount,
            items_count as i64,
            created_at
        ],
    )
    .map_err(|error| format!("No se pudo guardar el encabezado de venta: {error}"))?;

    let sale_id = tx.last_insert_rowid();

    for (snapshot, item, quantity) in &validated_items {
        let stock_before = if snapshot.sale_type == "weight" {
            round3(snapshot.stock)
        } else {
            snapshot.stock.round()
        };

        let stock_after = if snapshot.sale_type == "weight" {
            round3(stock_before - quantity)
        } else {
            (stock_before - quantity).round()
        };

        let line_total = round2(item.price * quantity);

        tx.execute(
            r#"
            INSERT INTO sale_items (
                sale_id,
                product_id,
                product_name,
                internal_code,
                barcode,
                sale_type,
                display_unit,
                unit_price,
                quantity,
                line_total,
                created_at
            )
            VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)
            "#,
            params![
                sale_id,
                snapshot.id,
                snapshot.name,
                snapshot.internal_code,
                snapshot.barcode,
                snapshot.sale_type,
                snapshot.display_unit,
                round2(item.price),
                quantity,
                line_total,
                created_at
            ],
        )
        .map_err(|error| format!("No se pudo guardar un renglón de venta: {error}"))?;

        tx.execute(
            r#"
            UPDATE products
            SET stock = ?1,
                updated_at = ?2
            WHERE id = ?3
            "#,
            params![stock_after, created_at, snapshot.id],
        )
        .map_err(|error| format!("No se pudo descontar inventario: {error}"))?;

        tx.execute(
            r#"
            INSERT INTO inventory_movements (
                product_id,
                user_id,
                movement_type,
                quantity,
                stock_before,
                stock_after,
                reference_type,
                reference_id,
                notes,
                created_at
            )
            VALUES (?1, ?2, 'sale_out', ?3, ?4, ?5, 'sale', ?6, ?7, ?8)
            "#,
            params![
                snapshot.id,
                user_id,
                quantity,
                stock_before,
                stock_after,
                sale_id,
                format!("Salida por venta {}", folio),
                created_at
            ],
        )
        .map_err(|error| format!("No se pudo registrar movimiento de inventario: {error}"))?;
    }

    tx.execute(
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
        VALUES (?1, 'sale_created', 'sales', 'sale', ?2, NULL, ?3)
        "#,
        params![user_id, sale_id, created_at],
    )
    .map_err(|error| format!("No se pudo registrar auditoría de venta: {error}"))?;

    tx.commit()
        .map_err(|error| format!("No se pudo confirmar la venta: {error}"))?;

    Ok(SaveSaleResponse {
        sale_id,
        folio,
        subtotal,
        total,
        paid,
        change: change_amount,
        items_count,
        created_at,
    })
}
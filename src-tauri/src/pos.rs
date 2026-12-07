// src-tauri/src/pos.rs
// Comando Tauri para exponer el catálogo activo del POS.
// Usa la misma conexión SQLite del estado global de la app.

use tauri::State;

use crate::{
    db,
    models::PosProductRow,
    state::AppState,
};

#[tauri::command]
pub fn pos_get_active_products(
    state: State<'_, AppState>,
) -> Result<Vec<PosProductRow>, String> {
    let conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo abrir la base de datos".to_string())?;

    db::get_active_pos_products(&conn)
}
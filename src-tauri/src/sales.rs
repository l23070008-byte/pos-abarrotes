use chrono::Utc;
use tauri::State;

use crate::{
    db,
    models::{SaveSaleInput, SaveSaleResponse},
    state::AppState,
};

#[tauri::command]
pub fn sales_create_sale(
    state: State<'_, AppState>,
    session_id: String,
    payload: SaveSaleInput,
) -> Result<SaveSaleResponse, String> {
    let user_id = {
        let mut sessions = state
            .sessions
            .lock()
            .map_err(|_| "No se pudo acceder a sesiones activas.".to_string())?;

        let session = sessions
            .get_mut(&session_id)
            .ok_or_else(|| "La sesión activa ya no es válida.".to_string())?;

        session.last_activity_at = Utc::now();
        session.user.id
    };

    let mut conn = state
        .db
        .lock()
        .map_err(|_| "No se pudo abrir la base de datos.".to_string())?;

    db::create_sale(&mut conn, user_id, payload)
}
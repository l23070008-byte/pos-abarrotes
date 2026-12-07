use std::{collections::HashMap, sync::Mutex};

use rusqlite::Connection;

use crate::models::SessionInfo;

// Estado global compartido de la aplicación.
// Aquí guardamos:
// 1) la conexión SQLite
// 2) las sesiones activas en memoria
pub struct AppState {
    pub db: Mutex<Connection>,
    pub sessions: Mutex<HashMap<String, SessionInfo>>,
}
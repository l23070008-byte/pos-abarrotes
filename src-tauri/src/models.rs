use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};

// =========================
// Auth / sesión
// =========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SessionUser {
    pub id: i64,
    pub username: String,
    pub full_name: String,
    pub role: String,
    pub permissions: Vec<String>,
    pub must_change_password: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AuthSessionResponse {
    pub session_id: String,
    pub user: SessionUser,
    pub expires_at: String,
}

#[derive(Debug, Clone)]
pub struct SessionInfo {
    pub session_id: String,
    pub user: SessionUser,
    pub created_at: DateTime<Utc>,
    pub last_activity_at: DateTime<Utc>,
    pub expires_at: DateTime<Utc>,
}

#[derive(Debug, Clone)]
pub struct UserRecord {
    pub id: i64,
    pub username: String,
    pub password_hash: String,
    pub full_name: String,
    pub active: bool,
    pub role_id: i64,
    pub role_code: String,
    pub must_change_password: bool,
    pub failed_login_attempts: i64,
    pub locked_until: Option<String>,
}

// =========================
// Catálogo POS
// =========================

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PosProductRow {
    pub id: String,
    pub name: String,
    pub internal_code: String,
    pub barcode: String,
    pub sale_type: String,
    pub display_unit: String,
    pub price: f64,
    pub stock: f64,
    pub is_active: bool,
}

// =========================
// Productos admin
// =========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProductAdminRow {
    pub id: i64,
    pub name: String,
    pub internal_code: String,
    pub barcode: String,
    pub sale_type: String,
    pub display_unit: String,
    pub price: f64,
    pub stock: f64,
    pub is_active: bool,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpsertProductInput {
    pub name: String,
    pub internal_code: String,
    pub barcode: String,
    pub sale_type: String,
    pub display_unit: String,
    pub price: f64,
    pub stock: f64,
    pub is_active: bool,
}

// =========================
// Venta real
// =========================

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveSaleLineInput {
    pub product_id: String,
    pub name: String,
    pub internal_code: String,
    pub barcode: String,
    pub sale_type: String,
    pub display_unit: String,
    pub price: f64,
    pub quantity: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveSaleInput {
    pub subtotal: f64,
    pub total: f64,
    pub paid: f64,
    pub change: f64,
    pub items: Vec<SaveSaleLineInput>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveSaleResponse {
    pub sale_id: i64,
    pub folio: String,
    pub subtotal: f64,
    pub total: f64,
    pub paid: f64,
    pub change: f64,
    pub items_count: usize,
    pub created_at: String,
}
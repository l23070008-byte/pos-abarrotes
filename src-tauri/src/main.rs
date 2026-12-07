#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod auth;
mod db;
mod models;
mod pos;
mod products;
mod sales;
mod state;

use tauri::Manager;

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let app_state = db::build_state(app)?;
            app.manage(app_state);
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            auth::auth_login,
            auth::auth_logout,
            auth::auth_me,
            auth::auth_change_password,
            pos::pos_get_active_products,
            sales::sales_create_sale,
            products::products_list,
            products::products_create,
            products::products_update,
            products::products_set_active
        ])
        .run(tauri::generate_context!())
        .expect("error al ejecutar Inventra POS");
}
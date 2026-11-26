#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    miyuki_desktop::builder()
        .run(tauri::generate_context!())
        .expect("No se pudo iniciar Miyuki");
}

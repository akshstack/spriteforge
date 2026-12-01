use base64::{engine::general_purpose, Engine as _};
use std::path::Path;
use tauri_plugin_dialog::DialogExt;

#[derive(serde::Serialize)]
struct LaunchFile {
    name: String,
    base64: String,
}

#[tauri::command]
fn get_launch_file() -> Option<LaunchFile> {
    let arg = std::env::args().nth(1)?;
    let path = Path::new(&arg);
    if !path.is_file() {
        return None;
    }
    let bytes = std::fs::read(path).ok()?;
    let name = path.file_name()?.to_string_lossy().to_string();
    Some(LaunchFile {
        name,
        base64: general_purpose::STANDARD.encode(&bytes),
    })
}

#[tauri::command]
fn save_file_dialog(app: tauri::AppHandle, default_name: String, base64_data: String) -> Result<bool, String> {
    let clean = base64_data.split(',').last().unwrap_or(&base64_data);
    let bytes = general_purpose::STANDARD.decode(clean).map_err(|e| e.to_string())?;
    let path = app.dialog().file().set_file_name(&default_name).blocking_save_file();
    if let Some(fp) = path {
        let p = fp.into_path().map_err(|e| e.to_string())?;
        std::fs::write(p, bytes).map_err(|e| e.to_string())?;
        Ok(true)
    } else {
        Ok(false)
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![get_launch_file, save_file_dialog])
        .run(tauri::generate_context!())
        .expect("error while running SpriteForge Studio");
}

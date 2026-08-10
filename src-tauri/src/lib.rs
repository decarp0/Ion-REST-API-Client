use keyring::Entry;

fn secret_entry(scope: &str) -> Result<Entry, String> {
    Entry::new("rest-client", scope).map_err(|error| error.to_string())
}

#[tauri::command]
fn secret_get(scope: String) -> Result<Option<String>, String> {
    match secret_entry(&scope)?.get_password() {
        Ok(value) => Ok(Some(value)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(error) => Err(error.to_string()),
    }
}

#[tauri::command]
fn secret_set(scope: String, value: String) -> Result<(), String> {
    secret_entry(&scope)?.set_password(&value).map_err(|error| error.to_string())
}

#[tauri::command]
fn secret_delete(scope: String) -> Result<(), String> {
    match secret_entry(&scope)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(error) => Err(error.to_string()),
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_http::init())
        .invoke_handler(tauri::generate_handler![secret_get, secret_set, secret_delete])
        .run(tauri::generate_context!())
        .expect("error while running Ion REST API Client");
}

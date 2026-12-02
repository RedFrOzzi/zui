use tauri::State;
use std::{fs, path::PathBuf, sync::Mutex};
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize, Clone, Default)]
pub struct AppSettings {
    pub executing_app_full_path: PathBuf
}

pub type AppSettingsMut = Mutex<AppSettings>;

pub struct AppStaticData {
    pub app_data_base_directory: PathBuf,
    pub update_dir_full_path: PathBuf,
    pub app_settings_full_path: PathBuf,
}

const SERVICE_FILE_NAME: &str = "service.bat";

pub fn load_or_default(path: &PathBuf) -> AppSettings {
    if !path.exists() {
        return AppSettings::default();
    }
    match std::fs::read_to_string(path) {
        Ok(contents) => match serde_json::from_str::<AppSettings>(&contents) {
            Ok(s) => s,
            Err(e) => {
                log::warn!("Failed to parse settings at {}: {e}", path.display());
                AppSettings::default()
            }
        },
        Err(e) => {
            log::warn!("Failed to read settings at {}: {e}", path.display());
            AppSettings::default()
        }
    }
}

pub fn save_settings_to_disk(
    app_settings_mut: &AppSettingsMut,
    static_paths: &AppStaticData,
) -> Result<(), String> {
    let snapshot = app_settings_mut
        .lock()
        .map_err(|e| format!("settings lock poisoned: {e}"))?
        .clone();

    let path = &static_paths.app_settings_full_path;
    let json = serde_json::to_string_pretty(&snapshot)
        .map_err(|e| format!("failed to serialize settings: {e}"))?;

    std::fs::write(path, json)
        .map_err(|e| format!("failed to write {}: {e}", path.display()))?;

    Ok(())
}

#[tauri::command]
pub async fn get_executing_app_path(app_settings: State<'_, AppSettingsMut>) -> Result<String, String> {
    let settings = app_settings.lock().map_err(|e| e.to_string())?;
    let path = settings.executing_app_full_path.clone().join(SERVICE_FILE_NAME);

    if !path.exists() || path.is_dir() {
        return Err("Исполняемые файлы не найдены".to_owned());
    }

    Ok(path.to_string_lossy().into_owned())
}

#[tauri::command]
pub async fn change_executing_app_path(new_path: PathBuf, app_settings: State<'_, AppSettingsMut>) -> Result<(), String> {
    let mut settings = app_settings.lock().map_err(|e| e.to_string())?;
    settings.executing_app_full_path = new_path;

    Ok(())
}

#[tauri::command]
pub async fn check_executing_app_version(app_settings: State<'_, AppSettingsMut>) -> Result<String, String> {
    let settings = app_settings.lock().map_err(|e| e.to_string())?;
    let path = settings.executing_app_full_path.clone().join(SERVICE_FILE_NAME);

    if !path.exists() || path.is_dir() {
        return Err("Исполняемые файлы не найдены".to_owned());
    }

    let content = fs::read_to_string(path)
        .map_err(|e| format!("Failed to read file: {e}"))?;

    let second_line = content
        .lines()
        .nth(1)
        .ok_or_else(|| "File has fewer than 2 lines".to_string())?;

    let version = second_line
        .split('=')
        .nth(1)
        .ok_or_else(|| "No '=' found in line".to_string())?
        .trim()
        .trim_end_matches('"')
        .to_string();

    Ok(version)
}
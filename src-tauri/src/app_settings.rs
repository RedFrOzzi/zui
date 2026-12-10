use serde::{Deserialize, Serialize};
use std::{fs, path::PathBuf, sync::Mutex};
use tauri::State;
use tauri_plugin_http::reqwest;
use tauri_plugin_opener::OpenerExt;

use crate::app_constants;

#[derive(Debug, Serialize, Deserialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub executing_app_full_path: PathBuf,
    pub selected_strategy: String,
    pub strategy_uses_list: Vec<StrategyUses>,
}

#[derive(Debug, Serialize, Deserialize, Clone, Default)]
#[serde(rename_all = "camelCase")]
pub struct StrategyUses {
    pub strategy_name: String,
    pub strategy_uses: usize,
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

    std::fs::write(path, json).map_err(|e| format!("failed to write {}: {e}", path.display()))?;

    Ok(())
}

#[tauri::command]
pub async fn get_executing_app_path(
    app_settings: State<'_, AppSettingsMut>,
) -> Result<String, String> {
    let settings = app_settings.lock().map_err(|e| e.to_string())?;
    let path = settings.executing_app_full_path.clone();

    if !path.exists() || path.is_file() {
        return Err("Папка с фалайми не найдена".to_owned());
    }

    Ok(path.to_string_lossy().into_owned())
}

#[tauri::command]
pub async fn change_executing_app_path(
    new_path: PathBuf,
    app_settings: State<'_, AppSettingsMut>,
) -> Result<(), String> {
    let mut settings = app_settings.lock().map_err(|e| e.to_string())?;
    settings.executing_app_full_path = new_path;

    Ok(())
}

#[tauri::command]
pub async fn check_executing_app_version(
    app_settings: State<'_, AppSettingsMut>,
) -> Result<String, String> {
    let settings = app_settings.lock().map_err(|e| e.to_string())?;
    let path = settings
        .executing_app_full_path
        .clone()
        .join(SERVICE_FILE_NAME);

    if !path.exists() || path.is_dir() {
        return Err("Исполняемые файлы не найдены".to_owned());
    }

    let content = fs::read_to_string(path).map_err(|e| format!("Failed to read file: {e}"))?;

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

#[tauri::command]
pub async fn check_github_latest_version() -> Result<String, String> {
    let response = reqwest::get(app_constants::GITHUB_VERSION_URL)
        .await
        .map_err(|e| format!("Request failed: {e}"))?;

    if !response.status().is_success() {
        return Err(format!("Server returned error: {}", response.status()));
    }

    let version = response
        .text()
        .await
        .map_err(|e| format!("Failed to read body: {e}"))?;

    Ok(version.trim().to_string())
}

#[tauri::command]
pub async fn get_selected_strategy(
    app_settings: State<'_, AppSettingsMut>,
) -> Result<String, String> {
    let settings = app_settings.lock().map_err(|e| e.to_string())?;
    let strategy = settings.selected_strategy.clone();

    Ok(strategy)
}

#[tauri::command]
pub async fn set_new_selected_strategy(
    strategy: String,
    app_settings: State<'_, AppSettingsMut>,
) -> Result<String, String> {
    let mut settings = app_settings.lock().map_err(|e| e.to_string())?;
    settings.selected_strategy = strategy.clone();

    Ok(strategy)
}

#[tauri::command]
pub async fn get_strategy_uses_list(
    app_settings: State<'_, AppSettingsMut>,
) -> Result<Vec<StrategyUses>, String> {
    let settings = app_settings.lock().map_err(|e| e.to_string())?;
    let list = settings.strategy_uses_list.clone();

    Ok(list)
}

#[tauri::command]
pub async fn increase_strategy_uses(
    strategy: String,
    app_settings: State<'_, AppSettingsMut>,
) -> Result<(), String> {
    let mut settings = app_settings.lock().map_err(|e| e.to_string())?;
    let entry = settings
        .strategy_uses_list
        .iter_mut()
        .find(|s| s.strategy_name == strategy);

    if let Some(strg_uses) = entry {
        strg_uses.strategy_uses += 1;
        return Ok(());
    } else {
        settings.strategy_uses_list.push(StrategyUses {
            strategy_name: strategy,
            strategy_uses: 1,
        });
    }

    Ok(())
}

#[tauri::command]
pub fn open_folder(app: tauri::AppHandle, path: String) -> Result<(), String> {
    let opener = app.opener();
    opener
        .open_path(&path, None::<&str>)
        .map_err(|e| e.to_string())?;

    Ok(())
}

// #[tauri::command]
// fn reveal_file_in_folder(app: tauri::AppHandle, file_path: String) -> Result<(), String> {
//     let opener = app.opener();

//     opener.reveal_item_in_dir(&file_path)
//         .map_err(|e| e.to_string())?;

//     Ok(())
// }

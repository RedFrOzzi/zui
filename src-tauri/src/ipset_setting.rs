use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::str::FromStr;

use serde::Deserialize;
use serde::Serialize;
use tauri::State;

use crate::app_settings::AppSettingsMut;

const LIST_RELATIVE: &str = "lists/ipset-all.txt";
const BACKUP_RELATIVE: &str = "lists/ipset-all.txt.backup";
const SENTINEL: &str = "203.0.113.113/32";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum IPSetMode {
    Any,
    None,
    Loaded,
}

impl IPSetMode {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Any => "any",
            Self::None => "none",
            Self::Loaded => "loaded",
        }
    }

    pub fn create_from_str(s: &str) -> Option<Self> {
        match s.trim().to_ascii_lowercase().as_str() {
            "any" => Some(Self::Any),
            "none" => Some(Self::None),
            "loaded" => Some(Self::Loaded),
            _ => None,
        }
    }
}

impl FromStr for IPSetMode {
    type Err = String;
    fn from_str(s: &str) -> Result<Self, Self::Err> {
        Self::create_from_str(s)
            .ok_or_else(|| format!("invalid IPSet mode: {s:?} (expected any, none, or loaded)"))
    }
}

#[tauri::command]
pub async fn command_get_ipset_mode(
    app_settings: State<'_, AppSettingsMut>,
) -> Result<IPSetMode, String> {
    let path = {
        let settings = app_settings.lock().map_err(|e| e.to_string())?;
        settings.executing_app_full_path.clone()
    };

    Ok(read_ipset_mode(&path))
}

#[tauri::command]
pub async fn command_set_ipset_mode(
    mode: IPSetMode,
    app_settings: State<'_, AppSettingsMut>,
) -> Result<(), String> {
    let path = {
        let settings = app_settings.lock().map_err(|e| e.to_string())?;
        settings.executing_app_full_path.clone()
    };

    set_ipset_mode(&path, mode).map_err(|e| e.to_string())?;
    Ok(())
}

fn list_path(base_dir: &Path) -> PathBuf {
    base_dir.join(LIST_RELATIVE)
}

fn backup_path(base_dir: &Path) -> PathBuf {
    base_dir.join(BACKUP_RELATIVE)
}

pub fn read_ipset_mode(base_dir: &Path) -> IPSetMode {
    let content = match fs::read_to_string(list_path(base_dir)) {
        Ok(c) => c,
        Err(_) => return IPSetMode::Any,
    };

    if content.is_empty() {
        return IPSetMode::Any;
    }

    if content.contains(SENTINEL) {
        IPSetMode::None
    } else {
        IPSetMode::Loaded
    }
}

pub fn set_ipset_mode(base_dir: &Path, mode: IPSetMode) -> io::Result<()> {
    let current = read_ipset_mode(base_dir);
    if current == mode {
        return Ok(());
    }

    let list = list_path(base_dir);
    let backup = backup_path(base_dir);

    if let Some(parent) = list.parent() {
        fs::create_dir_all(parent)?;
    }

    match mode {
        IPSetMode::Any => {
            if current == IPSetMode::Loaded {
                fs::copy(&list, &backup)?;
            }
            fs::write(&list, "")?;
        }
        IPSetMode::None => {
            if current == IPSetMode::Loaded {
                fs::copy(&list, &backup)?;
            }
            fs::write(&list, format!("{}\r\n", SENTINEL))?;
        }
        IPSetMode::Loaded => {
            if !backup.exists() {
                return Err(io::Error::new(
                    io::ErrorKind::NotFound,
                    "no backup IPSet list to restore; update the IPSet list via the service menu first",
                ));
            }
            fs::copy(&backup, &list)?;
        }
    }

    Ok(())
}

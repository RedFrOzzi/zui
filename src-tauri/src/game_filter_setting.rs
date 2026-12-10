use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use serde::Deserialize;
use serde::Serialize;
use tauri::State;

use crate::app_settings::AppSettingsMut;

const DEFAULT_PORT_RANGE: &str = "1024-65535";
const FLAG_RELATIVE: &str = "utils/game_filter.enabled";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
pub enum GameFilterMode {
    Disabled,
    TcpAndUdp,
    Tcp,
    Udp,
}

impl GameFilterMode {
    pub fn from_choice(choice: u8) -> Option<Self> {
        match choice {
            1 => Some(Self::Disabled),
            2 => Some(Self::TcpAndUdp),
            3 => Some(Self::Tcp),
            4 => Some(Self::Udp),
            _ => None,
        }
    }

    pub fn as_file_value(self) -> &'static str {
        match self {
            Self::Disabled => "disabled",
            Self::TcpAndUdp => "all",
            Self::Tcp => "tcp",
            Self::Udp => "udp",
        }
    }

    pub fn status_label(self) -> &'static str {
        match self {
            Self::Disabled => "disabled",
            Self::TcpAndUdp => "enabled (TCP and UDP)",
            Self::Tcp => "enabled (TCP)",
            Self::Udp => "enabled (UDP)",
        }
    }
}

#[derive(Debug, Clone)]
pub struct GameFilterSettings {
    pub mode: GameFilterMode,
    pub tcp_range: String,
    pub udp_range: String,
}

impl Default for GameFilterSettings {
    fn default() -> Self {
        Self {
            mode: GameFilterMode::Disabled,
            tcp_range: DEFAULT_PORT_RANGE.to_string(),
            udp_range: DEFAULT_PORT_RANGE.to_string(),
        }
    }
}

#[tauri::command]
pub async fn command_get_game_filter_mode(
    app_settings: State<'_, AppSettingsMut>,
) -> Result<GameFilterMode, String> {
    let path = {
        let settings = app_settings.lock().map_err(|e| e.to_string())?;
        settings.executing_app_full_path.clone()
    };

    let current_settings = read_game_filter_settings(&path);
    Ok(current_settings.mode)
}

#[tauri::command]
pub async fn command_set_game_filter_mode(
    mode: GameFilterMode,
    app_settings: State<'_, AppSettingsMut>,
) -> Result<(), String> {
    let path = {
        let settings = app_settings.lock().map_err(|e| e.to_string())?;
        settings.executing_app_full_path.clone()
    };

    set_game_filter_mode(&path, mode).map_err(|e| e.to_string())?;

    Ok(())
}

fn flag_path(base_dir: &Path) -> PathBuf {
    base_dir.join(FLAG_RELATIVE)
}

pub fn read_game_filter_settings(base_dir: &Path) -> GameFilterSettings {
    let mut settings = GameFilterSettings::default();

    let content = match fs::read_to_string(flag_path(base_dir)) {
        Ok(c) => c,
        Err(_) => return settings,
    };

    for raw_line in content.lines() {
        let line = raw_line.trim();
        if line.is_empty() {
            continue;
        }

        if let Some((key, value)) = line.split_once('=') {
            let value = value.trim();
            match key.trim().to_ascii_lowercase().as_str() {
                "mode" => {
                    settings.mode = match value.to_ascii_lowercase().as_str() {
                        "all" => GameFilterMode::TcpAndUdp,
                        "tcp" => GameFilterMode::Tcp,
                        "udp" => GameFilterMode::Udp,
                        _ => GameFilterMode::Disabled,
                    };
                }
                "tcp" if !value.is_empty() => {
                    settings.tcp_range = value.to_string();
                }
                "udp" if !value.is_empty() => {
                    settings.udp_range = value.to_string();
                }
                _ => {}
            }
        } else {
            match line.to_ascii_lowercase().as_str() {
                "all" => settings.mode = GameFilterMode::TcpAndUdp,
                "tcp" => settings.mode = GameFilterMode::Tcp,
                "udp" => settings.mode = GameFilterMode::Udp,
                _ => {}
            }
        }
    }

    settings
}

pub fn write_game_filter_settings(
    base_dir: &Path,
    settings: &GameFilterSettings,
) -> io::Result<()> {
    let path = flag_path(base_dir);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }

    let content = format!(
        "mode={}\ntcp={}\nudp={}\n",
        settings.mode.as_file_value(),
        settings.tcp_range,
        settings.udp_range,
    );

    fs::write(path, content)
}

pub fn set_game_filter_mode(base_dir: &Path, choice: GameFilterMode) -> io::Result<GameFilterMode> {
    let mut settings = read_game_filter_settings(base_dir);
    settings.mode = choice;
    write_game_filter_settings(base_dir, &settings)?;

    Ok(choice)
}

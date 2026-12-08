use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::str::FromStr;
use serde::Deserialize;
use serde::Serialize;
use tauri::State;

use crate::app_settings::AppSettingsMut;

const YOUTUBE_WS_RELATIVE: &str = "utils/youtube_ws.enabled";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
pub enum YoutubeWSMode {
    Disabled,
    WsFake,
    WsDisorder,
    WsDisorder2,
}

impl YoutubeWSMode {
    pub const ALL: [Self; 4] = [
        Self::Disabled,
        Self::WsFake,
        Self::WsDisorder,
        Self::WsDisorder2,
    ];

    pub fn as_str(self) -> &'static str {
        match self {
            Self::Disabled => "disabled",
            Self::WsFake => "ws-fake",
            Self::WsDisorder => "ws-disorder",
            Self::WsDisorder2 => "ws-disorder2",
        }
    }

    pub fn get_from_str(s: &str) -> Option<Self> {
        match s.trim().to_ascii_lowercase().as_str() {
            "disabled" => Some(Self::Disabled),
            "ws-fake" => Some(Self::WsFake),
            "ws-disorder" => Some(Self::WsDisorder),
            "ws-disorder2" => Some(Self::WsDisorder2),
            _ => None,
        }
    }

    pub fn lua_desync_actions(self) -> &'static str {
        match self {
            Self::Disabled => "",
            Self::WsFake => {
                "--lua-desync=fake:blob=gz:tcp_seq=-10000:tcp_ack=-66000:ip_id=zero:repeats=5 \
                 --lua-desync=multidisorder:pos=1,midsld:ip_id=zero"
            }
            Self::WsDisorder => "--lua-desync=multidisorder:pos=1,midsld-1:ip_id=zero",
            Self::WsDisorder2 => {
                "--lua-desync=multidisorder:pos=1,sld+2,midsld+2,endhost-3:ip_id=zero"
            }
        }
    }

    pub fn extra_options(self) -> Option<&'static str> {
        match self {
            Self::WsFake => Some("--blob=gz:0x00000000"),
            _ => None,
        }
    }
}

impl FromStr for YoutubeWSMode {
    type Err = String;
    fn from_str(s: &str) -> Result<Self, Self::Err> {
        YoutubeWSMode::get_from_str(s).ok_or_else(|| {
            format!(
                "invalid YouTube WS mode: {s:?} \
                 (expected one of: disabled, ws-fake, ws-disorder, ws-disorder2)"
            )
        })
    }
}

fn ws_file_path(base_dir: &Path) -> PathBuf {
    base_dir.join(YOUTUBE_WS_RELATIVE)
}

pub fn read_youtube_ws_mode(base_dir: &Path) -> io::Result<YoutubeWSMode> {
    let path = ws_file_path(base_dir);
    let raw = match fs::read_to_string(&path) {
        Ok(c) => c,
        Err(e) if e.kind() == io::ErrorKind::NotFound => {
            return Ok(YoutubeWSMode::WsDisorder);
        }
        Err(e) => return Err(e),
    };
    let content = raw.strip_prefix('\u{FEFF}').unwrap_or(&raw);

    for raw_line in content.lines() {
        let line = raw_line.trim();
        let Some((key, value)) = line.split_once('=') else {
            continue;
        };
        if !key.trim().eq_ignore_ascii_case("mode") {
            continue;
        }
        let value = value.trim();
        return Ok(
            YoutubeWSMode::get_from_str(value).unwrap_or(YoutubeWSMode::Disabled)
        );
    }

    Ok(YoutubeWSMode::Disabled)
}

pub fn set_youtube_ws_mode(base_dir: &Path, mode: YoutubeWSMode) -> io::Result<()> {
    let path = ws_file_path(base_dir);
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    }
    let content = format!("mode={}\r\n", mode.as_str());
    fs::write(&path, content)?;
    Ok(())
}

#[tauri::command]
pub async fn command_read_youtube_ws_mode(app_settings: State<'_, AppSettingsMut>) -> Result<YoutubeWSMode, String> {
    let path = {
        let settings = app_settings.lock().map_err(|e| e.to_string())?;
        settings.executing_app_full_path.clone()
    };

    let mode = read_youtube_ws_mode(&path).map_err(|e| e.to_string())?;
    Ok(mode)
}

#[tauri::command]
pub async fn command_set_youtube_ws_mode(mode: YoutubeWSMode, app_settings: State<'_, AppSettingsMut>) -> Result<(), String> {
    let path = {
        let settings = app_settings.lock().map_err(|e| e.to_string())?;
        settings.executing_app_full_path.clone()
    };

    set_youtube_ws_mode(&path, mode).map_err(|e| e.to_string())?;
    Ok(())
}
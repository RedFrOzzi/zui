use serde::Deserialize;
use serde::Serialize;
use sha2::{Digest, Sha256};
use tauri::State;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};
use std::fmt::Write as _;

use crate::app_settings::AppSettingsMut;

pub const ACTIVE_DISCORD_NAME: &str = "ACTIVE_DISCORD_UDP.bin";
pub const ACTIVE_GAME_NAME: &str = "ACTIVE_GAME_UDP.bin";

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum FakeType {
    DiscordUdp,
    GameFilterUdp,
}

impl FakeType {
    pub fn active_filename(self) -> &'static str {
        match self {
            Self::DiscordUdp => ACTIVE_DISCORD_NAME,
            Self::GameFilterUdp => ACTIVE_GAME_NAME,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::DiscordUdp => "Discord UDP",
            Self::GameFilterUdp => "GameFilter UDP",
        }
    }

    pub fn as_key(self) -> &'static str {
        match self {
            Self::DiscordUdp => "discord_udp",
            Self::GameFilterUdp => "game_filter_udp",
        }
    }

    pub fn from_key(s: &str) -> Option<Self> {
        match s.trim().to_ascii_lowercase().as_str() {
            "discord_udp" | "discord" => Some(Self::DiscordUdp),
            "game_filter_udp" | "game_filter" | "game" => Some(Self::GameFilterUdp),
            _ => None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FakeFile {
    pub number: usize,
    /// Base name without `.bin`
    pub name: String,
    /// Full path to the `.bin` file
    pub path: PathBuf,
    /// Lowercase SHA-256 hex digest
    pub hash: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FakesList {
    /// All selectable fakes, sorted naturally, numbered 1..=N.
    pub fakes: Vec<FakeFile>,
    /// Name of the fake currently in use for Discord UDP, if identifiable.
    pub current_discord: Option<String>,
    /// Name of the fake currently in use for GameFilter UDP, if identifiable.
    pub current_game: Option<String>,
}

impl FakesList {
    pub fn current_for(&self, t: FakeType) -> Option<&str> {
        match t {
            FakeType::DiscordUdp => self.current_discord.as_deref(),
            FakeType::GameFilterUdp => self.current_game.as_deref(),
        }
    }
}

fn sha256_hex(path: &Path) -> io::Result<String> {
    let data = fs::read(path)?;
    let mut h = Sha256::new();
    h.update(&data);
    let digest = h.finalize();

    let mut out = String::with_capacity(digest.len() * 2);
    for byte in digest.iter() {
        write!(&mut out, "{:02x}", byte).expect("writing to String cannot fail");
    }
    Ok(out)
}

pub fn list_fakes(base_dir: &Path) -> io::Result<FakesList> {
    let bin_dir = base_dir.join("bin");
    if !bin_dir.is_dir() {
        return Err(io::Error::new(
            io::ErrorKind::NotFound,
            format!("bin folder not found at {}", bin_dir.display()),
        ));
    }

    let discord_hash = sha256_hex(&bin_dir.join(ACTIVE_DISCORD_NAME)).ok();
    let game_hash = sha256_hex(&bin_dir.join(ACTIVE_GAME_NAME)).ok();

    let mut candidates: Vec<(String, PathBuf, String)> = Vec::new();
    for entry in fs::read_dir(&bin_dir)? {
        let entry = entry?;
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        let is_bin = path
            .extension()
            .and_then(|e| e.to_str())
            .map(|e| e.eq_ignore_ascii_case("bin"))
            .unwrap_or(false);
        if !is_bin {
            continue;
        }
        let stem = match path.file_stem().and_then(|s| s.to_str()) {
            Some(s) => s.to_string(),
            None => continue,
        };
        if stem.starts_with("ACTIVE_") {
            continue;
        }
        let hash = match sha256_hex(&path) {
            Ok(h) => h,
            Err(_) => continue,
        };
        candidates.push((stem, path, hash));
    }

    candidates.sort_by(|a, b| natural_cmp(&a.0, &b.0));

    let mut current_discord = None;
    let mut current_game = None;
    let mut fakes = Vec::with_capacity(candidates.len());

    for (i, (name, path, hash)) in candidates.into_iter().enumerate() {
        if let Some(ref h) = discord_hash
            && h.eq_ignore_ascii_case(&hash) {
                current_discord = Some(name.clone());
            }
        if let Some(ref h) = game_hash
            && h.eq_ignore_ascii_case(&hash) {
                current_game = Some(name.clone());
            }
        fakes.push(FakeFile {
            number: i + 1,
            name,
            path,
            hash,
        });
    }

    Ok(FakesList {
        fakes,
        current_discord,
        current_game,
    })
}

pub fn replace_active_fake(
    base_dir: &Path,
    fake_type: FakeType,
    number: usize,
) -> io::Result<()> {
    let list = list_fakes(base_dir)?;

    if number == 0 || number > list.fakes.len() {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            format!(
                "fake number {} is out of range (expected 1..={})",
                number,
                list.fakes.len()
            ),
        ));
    }

    let source = &list.fakes[number - 1];
    let target = base_dir
        .join("bin")
        .join(fake_type.active_filename());

    fs::copy(&source.path, &target)?;
    Ok(())
}

fn natural_cmp(a: &str, b: &str) -> std::cmp::Ordering {
    use std::cmp::Ordering;
    let mut ai = a.chars().peekable();
    let mut bi = b.chars().peekable();
    loop {
        match (ai.peek().copied(), bi.peek().copied()) {
            (None, None) => return Ordering::Equal,
            (None, Some(_)) => return Ordering::Less,
            (Some(_), None) => return Ordering::Greater,
            (Some(ac), Some(bc)) => {
                if ac.is_ascii_digit() && bc.is_ascii_digit() {
                    let mut an = String::new();
                    while let Some(c) = ai.peek().copied() {
                        if c.is_ascii_digit() {
                            an.push(c);
                            ai.next();
                        } else {
                            break;
                        }
                    }
                    let mut bn = String::new();
                    while let Some(c) = bi.peek().copied() {
                        if c.is_ascii_digit() {
                            bn.push(c);
                            bi.next();
                        } else {
                            break;
                        }
                    }
                    let an_trim = an.trim_start_matches('0');
                    let bn_trim = bn.trim_start_matches('0');
                    let an_num = if an_trim.is_empty() { "0" } else { an_trim };
                    let bn_num = if bn_trim.is_empty() { "0" } else { bn_trim };
                    let cmp = an_num
                        .len()
                        .cmp(&bn_num.len())
                        .then_with(|| an_num.cmp(bn_num));
                    if cmp != Ordering::Equal {
                        return cmp;
                    }
                } else {
                    let cmp = ac.to_ascii_lowercase().cmp(&bc.to_ascii_lowercase());
                    if cmp != Ordering::Equal {
                        return cmp;
                    }
                    ai.next();
                    bi.next();
                }
            }
        }
    }
}

#[tauri::command]
pub async fn command_get_fakes_list(app_settings: State<'_, AppSettingsMut>) -> Result<FakesList, String> {
    let path = {
        let settings = app_settings.lock().map_err(|e| e.to_string())?;
        settings.executing_app_full_path.clone()
    };

    let list = list_fakes(&path).map_err(|e| e.to_string())?;
    Ok(list)
}

#[tauri::command]
pub async fn command_replace_active_fake(fake_type: FakeType, number: usize, app_settings: State<'_, AppSettingsMut>) -> Result<(), String> {
    let path = {
        let settings = app_settings.lock().map_err(|e| e.to_string())?;
        settings.executing_app_full_path.clone()
    };

    replace_active_fake(&path, fake_type, number).map_err(|e| e.to_string())?;
    Ok(())
}
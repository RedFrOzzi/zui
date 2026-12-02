use std::ffi::OsStr;
use std::fs;
use std::sync::Mutex;
use tauri::State;
use std::process::{Command, Stdio};
use std::os::windows::process::CommandExt;
use crate::app_settings::AppSettingsMut;
use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System};

const CREATE_NO_WINDOW: u32 = 0x08000000;
pub type SystemMut = Mutex<System>;

#[tauri::command]
pub fn list_bat_scripts(app_settings_mut: State<'_, AppSettingsMut>) -> Result<Vec<String>, String> {
    let guard = app_settings_mut.lock().map_err(|e| e.to_string())?;
    let path = guard.executing_app_full_path.clone();

    if !path.is_dir() {
        return Err("Указан неверный путь к программе".to_owned());
    }

    let mut names: Vec<String> = fs::read_dir(&path)
        .map_err(|e| format!("Неудачная попытка чтения содержимого папки: {e}"))?
        .filter_map(|entry| {
            let entry = entry.ok()?;
            let path = entry.path();

            if !path.is_file() {
                return None;
            }

            let is_bat = path
                .extension()
                .and_then(|ext| ext.to_str())
                .map(|ext| ext.eq_ignore_ascii_case("bat"))
                .unwrap_or(false);

            if !is_bat {
                return None;
            }

            path.file_stem()
                .and_then(|stem| stem.to_str())
                .map(|s| s.to_string())
        })
        .collect();

    names.sort_by_key(|s| s.to_lowercase());
    Ok(names)
}

#[tauri::command]
pub fn run_bat_script(script_name: String, app_settings_mut: State<'_, AppSettingsMut>) -> Result<(), String> {
    if script_name.is_empty()
        || script_name.contains(['/', '\\'])
        || script_name.contains("..")
    {
        return Err(format!("Имя стратегии неверно: {script_name}"));
    }

    let base_dir = {
        let guard = app_settings_mut.lock().map_err(|e| e.to_string())?;
        guard.executing_app_full_path.clone()
    };

    let script_path = base_dir.join(format!("{script_name}.bat"));
    if !script_path.is_file() {
        return Err(format!("Стратегия не найдена: {}", script_path.display()));
    }

    let mut command = Command::new("cmd.exe");
    command
        .arg("/C")
        .arg(&script_path)
        .creation_flags(CREATE_NO_WINDOW)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());

    command.spawn().map_err(|e| format!("Failed to spawn process: {e}"))?;

    Ok(())
}

#[tauri::command]
pub fn is_process_running(process_name: String, system_state: State<'_, SystemMut>) -> Result<bool, String> {
    let mut system = system_state
        .lock()
        .map_err(|e| format!("Can't get locked System struct. {e}"))?;

    system.refresh_processes_specifics(
        ProcessesToUpdate::All,
        true,
        ProcessRefreshKind::nothing());

    if system
        .processes_by_exact_name(OsStr::new(&process_name))
        .next()
        .is_some() {
            return Ok(true)
        }

    Ok(false)
}

#[tauri::command]
pub fn kill_process(process_name: String, system_state: State<'_, SystemMut>) -> Result<bool, String> {
    let mut system = system_state
        .lock()
        .map_err(|e| format!("Can't get locked System struct. {e}"))?;

    system.refresh_processes_specifics(
        ProcessesToUpdate::All,
        true,
        ProcessRefreshKind::nothing());

    let Some(process) = system
        .processes_by_exact_name(OsStr::new(&process_name))
        .next() else {
            return Err("Процесс не найден".to_owned());
        };

    Ok(process.kill())
}

#[tauri::command]
pub fn relaunch_script(process_name: String, script_name: String,
     system_state: State<'_, SystemMut>, app_settings_mut: State<'_, AppSettingsMut>) -> Result<bool, String> {
    let mut system = system_state
        .lock()
        .map_err(|e| format!("Can't get locked System struct. {e}"))?;

    system.refresh_processes_specifics(
        ProcessesToUpdate::All,
        true,
        ProcessRefreshKind::nothing());

    let Some(process) = system
        .processes_by_exact_name(OsStr::new(&process_name))
        .next() else {
            return Err("Процесс не найден".to_owned());
        };

    let kill_res = process.kill();
    if !kill_res {
        return Err("Процесс не может быть закрыт. Возможно программа открыта не от администратора.".to_owned());
    }

    if script_name.is_empty()
        || script_name.contains(['/', '\\'])
        || script_name.contains("..")
    {
        return Err(format!("Имя стратегии неверно: {script_name}"));
    }

    let base_dir = {
        let guard = app_settings_mut.lock().map_err(|e| e.to_string())?;
        guard.executing_app_full_path.clone()
    };

    let script_path = base_dir.join(format!("{script_name}.bat"));
    if !script_path.is_file() {
        return Err(format!("Стратегия не найдена: {}", script_path.display()));
    }

    let mut command = Command::new("cmd.exe");
    command
        .arg("/C")
        .arg(&script_path)
        .creation_flags(CREATE_NO_WINDOW)
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());

    command.spawn().map_err(|e| format!("Failed to spawn process: {e}"))?;

    Ok(true)
}
use std::io;
use std::path::Path;
use std::process::{Child, Command, Stdio};

#[cfg(windows)]
use std::os::windows::process::CommandExt;

use tauri::State;

use crate::app_settings::AppSettingsMut;

#[cfg(windows)]
const CREATE_NEW_CONSOLE: u32 = 0x0000_0010;
#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub fn check_powershell_available() -> io::Result<bool> {
    let mut cmd = Command::new("powershell");
    cmd.args([
        "-NoProfile",
        "-Command",
        "if ($PSVersionTable -and $PSVersionTable.PSVersion -and \
         $PSVersionTable.PSVersion.Major -ge 3) { exit 0 } else { exit 1 }",
    ])
    .stdin(Stdio::null())
    .stdout(Stdio::null())
    .stderr(Stdio::null());

    #[cfg(windows)]
    cmd.creation_flags(CREATE_NO_WINDOW);

    Ok(cmd.status()?.success())
}

pub fn run_strategy_tests(base_dir: &Path) -> io::Result<Child> {
    let script = base_dir.join("utils").join("test zapret.ps1");
    if !script.is_file() {
        return Err(io::Error::new(
            io::ErrorKind::NotFound,
            format!("test script not found: {}", script.display()),
        ));
    }

    let mut cmd = Command::new("powershell");
    cmd.args(["-NoProfile", "-ExecutionPolicy", "Bypass", "-File"])
        .arg(&script);

    #[cfg(windows)]
    cmd.creation_flags(CREATE_NEW_CONSOLE);

    cmd.spawn()
}

#[tauri::command]
pub async fn command_run_strategy_tests(
    app_settings: State<'_, AppSettingsMut>,
) -> Result<u32, String> {
    let path = {
        let settings = app_settings.lock().map_err(|e| e.to_string())?;
        settings.executing_app_full_path.clone()
    };

    if !check_powershell_available().map_err(|e| e.to_string())? {
        return Err(
            "PowerShell 3.0 or newer is required. Please upgrade PowerShell and retry."
                .into(),
        );
    }

    let child = run_strategy_tests(Path::new(&path)).map_err(|e| e.to_string())?;
    Ok(child.id())
}
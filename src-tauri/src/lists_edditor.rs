use std::fs;
use std::path::{Path, PathBuf};

const ALLOWED_FILES: &[&str] = &[
    "ipset-exclude-user.txt",
    "list-exclude-user.txt",
    "list-general-user.txt",
];

const DEFAULT_LINE: &str = "domain.example.abc";

fn resolve_path(base_path: &str, file_name: &str) -> Result<PathBuf, String> {
    if !ALLOWED_FILES.contains(&file_name) {
        return Err(format!("File '{file_name}' is not allowed"));
    }
    Ok(Path::new(base_path).join("lists").join(file_name))
}

/// Reads a list file. If it doesn't exist, creates it with the template line.
#[tauri::command]
pub fn read_list_file(base_path: String, file_name: String) -> Result<Vec<String>, String> {
    let path = resolve_path(&base_path, &file_name)?;

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("create_dir_all: {e}"))?;
    }

    if !path.exists() {
        fs::write(&path, format!("{DEFAULT_LINE}\n"))
            .map_err(|e| format!("write template: {e}"))?;
    }

    let content = fs::read_to_string(&path).map_err(|e| format!("read: {e}"))?;
    Ok(content.lines().map(str::to_string).collect())
}

/// Writes the full list. Trims lines, drops empties, and falls back to the
/// template line if the result would be empty (files must never be empty).
#[tauri::command]
pub fn write_list_file(
    base_path: String,
    file_name: String,
    lines: Vec<String>,
) -> Result<(), String> {
    let path = resolve_path(&base_path, &file_name)?;

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("create_dir_all: {e}"))?;
    }

    let cleaned: Vec<String> = lines
        .into_iter()
        .map(|l| l.trim().to_string())
        .filter(|l| !l.is_empty())
        .collect();

    let content = if cleaned.is_empty() {
        format!("{DEFAULT_LINE}\n")
    } else {
        format!("{}\n", cleaned.join("\n"))
    };

    fs::write(&path, content).map_err(|e| format!("write: {e}"))?;
    Ok(())
}

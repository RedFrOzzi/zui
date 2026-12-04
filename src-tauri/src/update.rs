use serde::Serialize;
use tauri::State;
use std::ffi::OsStr;
use std::fs;
use std::io;
use std::path::{Path, PathBuf};

use crate::app_settings::AppStaticData;

const UTILS_DIR_NAME: &str = "utils";
const LISTS_DIR_NAME: &str = "lists";

#[derive(Debug, Serialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct UpdateReport {
    pub deleted_files: usize,
    pub deleted_dirs: usize,
    pub skipped_deletions: Vec<String>,
    pub copied_files: usize,
    pub skipped_copies: Vec<String>,
}

fn clear_directory(dir: &Path, report: &mut UpdateReport) -> io::Result<()> {
    let bat_ext: Option<&OsStr> = Some(OsStr::new("bat"));
    let bin_folder_name: Option<&OsStr> = Some(OsStr::new("bin"));

    for entry in fs::read_dir(dir)? {
        let entry = entry?;
        let path = entry.path();
        let ft = entry.file_type()?;
        let fname = entry.file_name();
        let parent_dir_name = path.parent().and_then(|parent| parent.file_name());

        if ft.is_dir() {

            //skip lists, utils
            if fname == LISTS_DIR_NAME || fname == UTILS_DIR_NAME {
                report.skipped_deletions.push(path.display().to_string());
                continue;
            }

            clear_directory(&path, report)?;
            if fs::remove_dir(&path).is_ok() {
                report.deleted_dirs += 1;
            } else {
                report.skipped_deletions.push(path.display().to_string());
            }
            continue;
        }

        //skip all files except .bat files and files inside bin directory
        if parent_dir_name == bin_folder_name {
            if fs::remove_file(&path).is_ok() {
                report.deleted_files += 1;
            } else {
                report.skipped_deletions.push(path.display().to_string());
            }

            continue;
        }

        if path.extension() == bat_ext {
            if fs::remove_file(&path).is_ok() {
                report.deleted_files += 1;
            } else {
                report.skipped_deletions.push(path.display().to_string());
            }

            continue;
        }

        //log skiped files
        report.skipped_deletions.push(path.display().to_string());
    }
    Ok(())
}

fn full_clear_directory<P: AsRef<Path>>(path: P) -> io::Result<()> {
    fs::remove_dir_all(&path)?;
    fs::create_dir(&path)?;
    Ok(())
}

fn copy_directory(src: &Path, dst: &Path, report: &mut UpdateReport) -> io::Result<()> {
    fs::create_dir_all(dst)?;

    for entry in fs::read_dir(src)? {
        let entry = entry?;
        let src_path = entry.path();
        let dst_path = dst.join(entry.file_name());
        let ft = entry.file_type()?;

        if ft.is_dir() {
            copy_directory(&src_path, &dst_path, report)?;
        } else if dst_path.exists() {
            report.skipped_copies.push(dst_path.display().to_string());
        } else if fs::copy(&src_path, &dst_path).is_ok() {
            report.copied_files += 1;
        } else {
            report.skipped_copies.push(dst_path.display().to_string());
        }
    }
    Ok(())
}

fn is_subpath(parent: &Path, child: &Path) -> bool {
    let (Ok(p), Ok(c)) = (parent.canonicalize(), child.canonicalize()) else {
        return false;
    };
    c.starts_with(&p)
}

fn create_target_path(base_path: &Path, archive_name: &str) -> Option<PathBuf> {
    let dir_name = Path::new(archive_name).file_stem()?;
    Some(base_path.join(dir_name))
}

#[tauri::command]
pub fn get_update_dir_path(app_static_data: State<'_, AppStaticData>) -> PathBuf {
    app_static_data.update_dir_full_path.clone()
}

#[tauri::command]
pub async fn update_program_files(
    target_dir: String,
    source_dir_name: String,
    app_static_data: State<'_, AppStaticData>
) -> Result<UpdateReport, String> {
    let Some(source) = create_target_path(&app_static_data.update_dir_full_path, &source_dir_name) else {
        return Err("Could not create source folder for copy".to_owned());
    };
    let target = PathBuf::from(&target_dir);

    if !source.is_dir() {
        return Err("Source directory does not exist".to_owned());
    }
    if !target.is_dir() {
        return Err("Target directory does not exist".to_owned());
    }

    if is_subpath(&target, &source) || is_subpath(&source, &target) {
        return Err(
            "Source and target directories must not be nested inside each other".into(),
        );
    }

    tauri::async_runtime::spawn_blocking(move || {
        let mut report = UpdateReport::default();

        clear_directory(&target, &mut report)
            .map_err(|e| format!("Failed to clear target directory: {e}"))?;

        copy_directory(&source, &target, &mut report)
            .map_err(|e| format!("Failed to copy files: {e}"))?;

        full_clear_directory(&source)
            .map_err(|e| format!("Failed to remove temp files: {e}"))?;

        Ok(report)
    })
    .await
    .map_err(|e| format!("Background task failed: {e}"))?
}
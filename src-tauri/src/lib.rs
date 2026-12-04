use std::fs;
use sysinfo::System;
use tauri::{Manager, RunEvent};
use crate::{app_settings::AppStaticData, executing_app::SystemMut};

pub mod update;
pub mod app_settings;
pub mod executing_app;
pub mod app_constants;

const UPDATE_FILES_DIR_NAME: &str = "update_tmp";
const SETTINGS_FILE_NAME: &str = "app-settings.json";

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_upload::init())
        .plugin(
            tauri_plugin_log::Builder::new()
                .target(tauri_plugin_log::Target::new(
                    tauri_plugin_log::TargetKind::LogDir {
                        file_name: Some("logs".to_string()),
                    },
                ))
                .max_file_size(40_000)
                .rotation_strategy(tauri_plugin_log::RotationStrategy::KeepOne)
                .level(tauri_plugin_log::log::LevelFilter::Error)
                .build(),
        )
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            //Creating update folder and adding it to DI
            let app_data_dir = app.path()
                .app_local_data_dir()
                .map_err(|e| format!("Can't find APPDATA path. {e}"))?;

            fs::create_dir_all(&app_data_dir)
                .map_err(|e| format!("Can't create folder for app data. {e}"))?;

            let update_files_directory = app_data_dir.join(UPDATE_FILES_DIR_NAME);
            fs::create_dir_all(&update_files_directory)
                .map_err(|e| format!("Can't create tmp update directory. {e}"))?;

            //Adding settings to DI
            let settings_path = app_data_dir.join(SETTINGS_FILE_NAME);
            let loaded_settings = app_settings::load_or_default(&settings_path);

            //Adding Omni Fetch to DI
            let fetcher = omni_fetch::Fetcher::new()
                .map_err(|e| format!("Can't register omni fetcher. {e}"))?;

            //Adding System to DI
            let system = System::new()
                .map_err(|e| format!("Can't create System struct. {e}"))?;

            app.manage(fetcher);

            app.manage(app_settings::AppStaticData {
                app_data_base_directory: app_data_dir,
                update_dir_full_path: update_files_directory,
                app_settings_full_path: settings_path});

            app.manage(app_settings::AppSettingsMut::new(loaded_settings));

            app.manage(SystemMut::new(system));

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            omni_fetch::tauri_cmd::fetch,
            omni_fetch::tauri_cmd::download,
            omni_fetch::tauri_cmd::extract,
            update::update_program_files,
            update::get_update_dir_path,
            app_settings::change_executing_app_path,
            app_settings::get_executing_app_path,
            app_settings::check_executing_app_version,
            app_settings::check_github_latest_version,
            app_settings::get_selected_strategy,
            app_settings::set_new_selected_strategy,
            app_settings::get_strategy_uses_list,
            app_settings::increase_strategy_uses,
            executing_app::list_bat_scripts,
            executing_app::run_bat_script,
            executing_app::is_process_running,
            executing_app::kill_process,
            executing_app::relaunch_script
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| if let RunEvent::ExitRequested { .. } = event {
        let app_settings_state = app_handle.state::<app_settings::AppSettingsMut>();
        app_settings::save_settings_to_disk(&app_settings_state, &app_handle.state::<AppStaticData>())
        .unwrap_or_default();
    });
}

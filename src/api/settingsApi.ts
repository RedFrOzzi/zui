import { invoke } from "@tauri-apps/api/core";

export function getExecutingAppPath(): Promise<string> {
  return invoke<string>("get_executing_app_path");
}

export function changeExecutingAppPath(newPath: string): Promise<void> {
  return invoke<void>("change_executing_app_path", { newPath });
}

export function checkExecutigAppVersion(): Promise<string> {
  return invoke<string>("check_executing_app_version");
}

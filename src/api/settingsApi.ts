import { invoke } from "@tauri-apps/api/core";

export function changeExecutingAppPath(newPath: string): Promise<void> {
  return invoke<void>("change_executing_app_path", { newPath });
}

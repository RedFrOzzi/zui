import { invoke } from "@tauri-apps/api/core";

export function listBatScripts(): Promise<string[]> {
  return invoke<string[]>("list_bat_scripts");
}

export function runBatScript(scriptName: string): Promise<void> {
  return invoke<void>("run_bat_script", { scriptName });
}

export function isProcessRunning(): Promise<boolean> {
  return invoke<boolean>("is_process_running");
}

export function killProcess(): Promise<boolean> {
  return invoke<boolean>("kill_process");
}

export function relaunchScript(scriptName: string): Promise<boolean> {
  return invoke<boolean>("relaunch_script", { scriptName });
}

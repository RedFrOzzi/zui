import { invoke } from "@tauri-apps/api/core";

export type StrategyUses = {
  strategyName: string;
  strategyUses: number;
};

export function getExecutingAppPath(): Promise<string> {
  return invoke<string>("get_executing_app_path");
}

export function changeExecutingAppPath(newPath: string): Promise<void> {
  return invoke<void>("change_executing_app_path", { newPath });
}

export function checkExecutigAppVersion(): Promise<string> {
  return invoke<string>("check_executing_app_version");
}

export function checkGithubLatestVersion(): Promise<string> {
  return invoke<string>("check_github_latest_version");
}

export function setNewSelectedStrategy(strategy: string): Promise<string> {
  return invoke<string>("set_new_selected_strategy", { strategy });
}

export function getSelectedStrategy(): Promise<string> {
  return invoke<string>("get_selected_strategy");
}

export function getStrategyUsesList(): Promise<StrategyUses[]> {
  return invoke<StrategyUses[]>("get_strategy_uses_list");
}

export function increaseStrategyUses(strategy: string): Promise<void> {
  return invoke<void>("increase_strategy_uses", { strategy });
}

export function openFolder(path: string): Promise<void> {
  return invoke<void>("open_folder", { path });
}

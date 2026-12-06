import { invoke } from "@tauri-apps/api/core";

export type IPSetMode = "Any" | "None" | "Loaded";

export function getIpsetMode(): Promise<IPSetMode> {
  return invoke<IPSetMode>("command_get_ipset_mode");
}

export function setIpsetMode(mode: IPSetMode): Promise<void> {
  return invoke<void>("command_set_ipset_mode", { mode });
}

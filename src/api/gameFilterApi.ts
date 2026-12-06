import { invoke } from "@tauri-apps/api/core";

export type GameFilterMode = "Disabled" | "TcpAndUdp" | "Tcp" | "Udp";

export function getGameFilterMode(): Promise<GameFilterMode> {
  return invoke<GameFilterMode>("command_get_game_filter_mode");
}

export function setGameFilterMode(mode: GameFilterMode): Promise<void> {
  return invoke<void>("command_set_game_filter_mode", { mode });
}

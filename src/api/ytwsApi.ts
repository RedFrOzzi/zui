import { invoke } from "@tauri-apps/api/core";

export type YoutubeWSMode =
  | "Disabled"
  | "WsFake"
  | "WsDisorder"
  | "WsDisorder2";

export function getYoutubeWsMode(): Promise<YoutubeWSMode> {
  return invoke<YoutubeWSMode>("command_read_youtube_ws_mode");
}

export function setYoutubeWsMode(mode: YoutubeWSMode): Promise<void> {
  return invoke<void>("command_set_youtube_ws_mode", { mode });
}

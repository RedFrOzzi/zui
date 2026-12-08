import { invoke } from "@tauri-apps/api/core";

export type FakesList = {
  fakes: FakeFile[];
  currentDiscord: string | null;
  currentGame: string | null;
};

export type FakeFile = {
  number: number;
  name: string;
  path: string;
  hash: string;
};

export type FakeType = "discordUdp" | "gameFilterUdp";

export function getFakesList(): Promise<FakesList> {
  return invoke<FakesList>("command_get_fakes_list");
}

export function commandReplaceActiveFake(
  fakeType: FakeType,
  number: number,
): Promise<void> {
  return invoke<void>("command_replace_active_fake", { fakeType, number });
}

import { invoke } from "@tauri-apps/api/core";

export function runStrategyTests(): Promise<number> {
  return invoke<number>("command_run_strategy_tests");
}

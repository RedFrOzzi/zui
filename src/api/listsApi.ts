import { invoke } from "@tauri-apps/api/core";

export type ListFileName =
  | "ipset-exclude-user.txt"
  | "list-exclude-user.txt"
  | "list-general-user.txt";

export const LIST_FILES: ListFileName[] = [
  "list-general-user.txt",
  "list-exclude-user.txt",
  "ipset-exclude-user.txt",
];

export const readListFile = (basePath: string, fileName: ListFileName) =>
  invoke<string[]>("read_list_file", { basePath, fileName });

export const writeListFile = (
  basePath: string,
  fileName: ListFileName,
  lines: string[],
) => invoke<void>("write_list_file", { basePath, fileName, lines });

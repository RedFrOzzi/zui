import { invoke } from "@tauri-apps/api/core";

export interface UpdateReport {
  deletedFiles: number;
  deletedDirs: number;
  skippedDeletions: string[];
  copiedFiles: number;
  skippedCopies: string[];
}

export function updateProgramFiles(
  targetDir: string,
  sourceDirName: string,
): Promise<UpdateReport> {
  return invoke<UpdateReport>("update_program_files", {
    targetDir: targetDir,
    sourceDirName: sourceDirName,
  });
}

export function getDownloadDirectoryPath(): Promise<string> {
  return invoke<string>("get_update_dir_path");
}

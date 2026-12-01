import { fetch } from "@tauri-apps/plugin-http";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

// Types
interface GitHubRelease {
  tag_name: string;
  assets: Array<{
    name: string;
    browser_download_url: string;
  }>;
}

export interface FetchProgress {
  stage: "Downloading" | "Extracting" | "Done";
  downloaded: number;
  total: number | null;
}

export interface ExtractionData {
  name: string;
  extractedDir: string;
}

export async function getLatestReleaseVersion(
  owner: string,
  repo: string,
): Promise<string> {
  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/releases/latest`,
    {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
      },
    },
  );

  if (!response.ok) {
    throw new Error(`Status: ${response.status} for fetching latest version`);
  }

  const release: GitHubRelease = await response.json();
  return release.tag_name;
}

export async function downloadAndExtractLatestArchive(
  owner: string,
  repo: string,
  destDir: string,
  onProgress?: (progress: FetchProgress) => void,
): Promise<ExtractionData> {
  const releaseResponse = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/releases/latest`,
    {
      method: "GET",
      headers: { Accept: "application/vnd.github+json" },
    },
  );

  if (!releaseResponse.ok) {
    throw new Error(
      `Status: ${releaseResponse.status} for fetching latest version`,
    );
  }

  const release: GitHubRelease = await releaseResponse.json();

  const archiveAsset = release.assets.find((asset) =>
    asset.name.toLowerCase().endsWith(".zip"),
  );

  if (!archiveAsset) {
    throw new Error(`Archive not found`);
  }

  let unlisten: (() => void) | undefined;

  if (onProgress) {
    unlisten = await listen<FetchProgress>("fetch-progress", (event) => {
      onProgress(event.payload);
    });
  }

  try {
    const extractedDir = await invoke<string>("fetch", {
      req: {
        url: archiveAsset.browser_download_url,
        destDir,
      },
    });

    return {
      name: archiveAsset.name,
      extractedDir: extractedDir,
    };
  } finally {
    if (unlisten) unlisten();
  }
}

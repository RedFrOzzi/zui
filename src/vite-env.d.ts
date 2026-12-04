/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_GITHUB_REPO: string;
  readonly VITE_GITHUB_REPO_OWNER: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

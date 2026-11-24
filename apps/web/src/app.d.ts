/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly PUBLIC_DATA_ORIGIN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

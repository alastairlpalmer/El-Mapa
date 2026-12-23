/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  /** Writing feedback (Phase 4): "off" (default), "on" (Edge Function) or "stand-in". */
  readonly VITE_AI_FEEDBACK?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

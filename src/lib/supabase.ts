import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase browser client. Env placeholders only — no real project exists
 * yet (Hamza to create it). When VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY
 * are empty the app runs in local/demo mode and `supabase` is null.
 */
const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;

export const supabaseConfigured = Boolean(url && key);

export const supabase: SupabaseClient | null =
  supabaseConfigured && url && key ? createClient(url, key) : null;

/** Minimal player row shape the server functions read/write. */
export interface HivePlayerRow {
  id: number;
  state: unknown;
  version: number;
  updated_at: string;
}

/**
 * Server-only Telegram identity + player state helpers.
 *
 * RUNS ONLY ON THE SERVER (Supabase Edge Functions / server runtime).
 * Never import this file from browser code: it reads SUPABASE_SERVICE_ROLE_KEY
 * and TELEGRAM_BOT_TOKEN from server env. Mirrors STONE's
 * lumi-identity.server.ts / telegram-auth.server.ts pattern.
 *
 * Identity comes only from signed Telegram initData (HMAC-SHA256 against
 * the bot token) or authenticated webhook deliveries.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { HiveState } from "../lib/economy.js";
import { initialHiveState } from "../lib/economy.js";

const supabaseUrl = process.env["SUPABASE_URL"] ?? "";
const serviceKey = process.env["SUPABASE_SERVICE_ROLE_KEY"] ?? "";
const botToken = process.env["TELEGRAM_BOT_TOKEN"] ?? "";

/** Lazily created so importing this module without server env fails closed with a clear error, not a crash. */
let adminClient: SupabaseClient | null = null;
export function supabaseAdmin(): SupabaseClient {
  if (!supabaseUrl || !serviceKey) {
    throw new Error("HIVE server is not configured (Supabase credentials missing).");
  }
  if (!adminClient) {
    adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return adminClient;
}

export interface TelegramIdentity {
  id: number;
  username?: string;
  first_name?: string;
}

/** Verify Telegram initData (HMAC-SHA256, auth_date within 24h) and return the user. */
export async function telegramIdentity(initData: string): Promise<TelegramIdentity> {
  if (!botToken) throw new Error("Telegram bot is not configured on the server.");
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) throw new Error("Missing Telegram signature.");
  params.delete("hash");
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode("WebAppData"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const secret = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(botToken));
  const dataKey = await crypto.subtle.importKey("raw", secret, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", dataKey, new TextEncoder().encode(dataCheckString));
  const hex = [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (hex !== hash) throw new Error("Invalid Telegram signature.");
  const authDate = Number(params.get("auth_date") ?? 0);
  if (!authDate || Date.now() / 1000 - authDate > 86400) throw new Error("Telegram session expired. Reopen the app.");
  const user = JSON.parse(params.get("user") ?? "{}") as TelegramIdentity;
  if (!user.id) throw new Error("Missing Telegram user.");
  return user;
}

/** Read a player's state + optimistic-concurrency version from Supabase. */
export async function readPlayer(userId: number): Promise<{ state: HiveState; version: number }> {
  const { data, error } = await supabaseAdmin()
    .from("hive_players")
    .select("state, version")
    .eq("id", userId)
    .maybeSingle();
  if (error) throw new Error("Could not load your hive.");
  if (!data) return { state: initialHiveState(), version: 0 };
  return { state: data.state as HiveState, version: data.version as number };
}

/** Save a computed state with optimistic-concurrency retry (up to 4 attempts). */
export async function saveWithRetry(
  userId: number,
  compute: (state: HiveState) => HiveState | null,
): Promise<HiveState> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { state, version } = await readPlayer(userId);
    const next = compute(state);
    if (next === null || next === state) return state;
    const { data: saved, error } = await supabaseAdmin().rpc("hive_save_state", {
      p_id: userId,
      p_version: version,
      p_state: JSON.parse(JSON.stringify(next)),
    });
    if (error) throw new Error("Could not save your balance.");
    if (saved) return next;
  }
  throw new Error("Balance changed. Please try again.");
}

/**
 * Client for the HIVE server API (Vercel functions in api/). Every call
 * carries the signed Telegram initData; the server is the source of truth
 * and the client never credits a balance on its own.
 */
import type { HiveState } from "./economy";
import type { JarTier } from "./honeyjar";

export class HiveApiError extends Error {}

export interface HiveConfig {
  merchantWallet: string | null;
  merchantConfigured: boolean;
  botConfigured: boolean;
  botUsername: string | null;
  adsgramBlockId: string | null;
  adsConfigured: boolean;
  supabaseConfigured: boolean;
  feeTon: number;
  products: { id: string; ton: number }[];
  bees: { id: string; priceTon: number }[];
}

export interface JarOpenResponse {
  state: HiveState;
  rarity: string;
  amount: number;
  jar: JarTier;
  petalsLeft: number;
  earnedToday: number;
}

export interface OrderQuote {
  orderId: string;
  amountTon: number;
  comment: string;
  merchantWallet: string;
}

async function post<T>(path: string, body: Record<string, unknown>): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    throw new HiveApiError("Could not reach the HIVE server. Check your connection and try again.");
  }
  let data: { ok?: boolean; error?: string } & Record<string, unknown>;
  try {
    data = (await res.json()) as typeof data;
  } catch {
    throw new HiveApiError("The HIVE server returned an unreadable response.");
  }
  if (!res.ok || data.ok === false) {
    throw new HiveApiError(typeof data.error === "string" ? data.error : "The HIVE server returned an error.");
  }
  return data as T;
}

export const fetchConfig = async (): Promise<HiveConfig> => {
  const res = await fetch("/api/hive-config");
  const data = (await res.json()) as HiveConfig & { ok?: boolean };
  if (!res.ok || data.ok === false) throw new HiveApiError("Could not load the HIVE server config.");
  return data;
};

export const apiLoadState = (initData: string, startParam?: string) =>
  post<{ state: HiveState }>("/api/hive-state", { initData, startParam });

export const apiStartForage = (initData: string) =>
  post<{ state: HiveState }>("/api/hive-forage", { initData, action: "start" });

export const apiClaimForage = (initData: string) =>
  post<{ state: HiveState }>("/api/hive-forage", { initData, action: "claim" });

export const apiClaimPetal = (initData: string) =>
  post<{ state: HiveState }>("/api/hive-forage", { initData, action: "petal" });

export const apiOpenJar = (initData: string, jar: JarTier) =>
  post<JarOpenResponse>("/api/hive-open-jar", { initData, jar });

export const apiCompleteMission = (initData: string, missionId: string) =>
  post<{ state: HiveState }>("/api/hive-mission", { initData, missionId });

export const apiConvert = (initData: string, amount: number, target: "HONEY" | "GRAM" = "HONEY", source: "NCTR" | "HONEY" = "NCTR") =>
  post<{ state: HiveState }>("/api/hive-convert", { initData, amount, target, source });

export const apiCreateOrder = (initData: string, kind: string) =>
  post<OrderQuote>("/api/hive-pay", { initData, kind });

export const apiVerifyPayment = (initData: string, kind: string, orderId: string) =>
  post<{ state: HiveState }>("/api/hive-verify-payment", { initData, kind, orderId });

export const apiWithdrawRequest = (initData: string, asset: "NCTR" | "HONEY" | "GRAM", amount: number, address: string) =>
  post<{ state: HiveState }>("/api/hive-withdraw-request", { initData, asset, amount, address });

export const apiWatchAd = (initData: string) =>
  post<{ state: HiveState }>("/api/hive-ads", { initData });

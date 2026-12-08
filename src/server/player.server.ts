/**
 * Server-only player actions: state load (with referral attribution),
 * missions that the server can verify without external accounts, NCTR →
 * HONEY conversion, fee/boost grants from verified payments, and
 * withdrawal requests (recorded as pending — payouts are manual until an
 * automatic payout process exists; the UI must never sell a guaranteed
 * instant unlock).
 */
import { readPlayer, saveWithRetry, telegramIdentity } from "./identity.server.js";
import {
  convertCoinsFixed,
  convertToGram,
  dayKey,
  grantWelcomeGift,
  initialHiveState,
  roundCoins,
  type HiveState,
} from "../lib/economy.js";
import { missionById, REFERRAL_REWARD_NCTR } from "../lib/missions.js";

/**
 * Load a player's state. On first load the flat $20 welcome gift
 * (200 NCTR) is granted server-side once — inside the optimistic-
 * concurrency save, so concurrent loads can never grant it twice.
 * Players who registered before the flat gift existed and never received
 * the old price-waiting gift get it once here too. On first load with a
 * referral start_param, attribute the referrer once.
 */
export async function loadPlayerServer(initData: string, startParam?: string) {
  const user = await telegramIdentity(initData);
  await saveWithRetry(user.id, (s) => {
    if (s.welcomeClaimed) return s;
    return grantWelcomeGift({ ...initialHiveState(), ...s });
  });
  const { state } = await readPlayer(user.id);
  const merged: HiveState = { ...initialHiveState(), ...state };

  const refMatch = startParam?.match(/^ref_(\d+)$/);
  const referrerId = refMatch ? Number(refMatch[1]) : 0;
  if (referrerId > 0 && referrerId !== user.id && (merged.referredBy ?? null) === null) {
    // Attribute once, then pay the referrer (idempotent on their side).
    await saveWithRetry(user.id, (s) =>
      (s.referredBy ?? null) === null ? { ...s, referredBy: referrerId } : s,
    );
    await saveWithRetry(referrerId, (s) => {
      const paid = s.referralPaidFor ?? [];
      if (paid.includes(user.id)) return s;
      return {
        ...s,
        referrals: s.referrals + 1,
        coins: roundCoins(s.coins + REFERRAL_REWARD_NCTR),
        referralPaidFor: [...paid, user.id],
      };
    });
    return readPlayer(user.id).then((r) => r.state);
  }
  return merged;
}

/**
 * Complete a mission. Only kinds the server can verify on its own are
 * granted: daily check-in (once per UTC day) and invite counts (from the
 * server-owned referrals counter). join-channel / follow-x need the HIVE
 * Telegram bot / X API and fail closed until those exist.
 */
export async function completeMissionServer(initData: string, missionId: string) {
  const user = await telegramIdentity(initData);
  const mission = missionById(missionId);
  if (!mission) throw new Error("Unknown mission.");
  const now = Date.now();
  return saveWithRetry(user.id, (state) => {
    if (state.completedMissions.includes(missionId)) return state;
    if (mission.kind === "daily") {
      if (state.lastCheckinDay === dayKey(now)) {
        throw new Error("Daily check-in already claimed today.");
      }
      return {
        ...state,
        coins: roundCoins(state.coins + mission.rewardNctr),
        completedMissions: [...state.completedMissions, missionId],
        lastCheckinDay: dayKey(now),
      };
    }
    if (mission.kind === "invite") {
      const need = missionId === "invite-3" ? 3 : 1;
      if (state.referrals < need) {
        throw new Error(`Invite ${need} verified friend${need === 1 ? "" : "s"} first.`);
      }
      return {
        ...state,
        coins: roundCoins(state.coins + mission.rewardNctr),
        completedMissions: [...state.completedMissions, missionId],
      };
    }
    throw new Error("This mission is verified by the HIVE Telegram bot, which is not connected yet.");
  });
}

/**
 * Convert at the fixed rates: NCTR → HONEY (10 NCTR = 1 HONEY, the
 * default) or NCTR/HONEY → GRAM (10 NCTR = 1 GRAM, 1 HONEY = 1 GRAM).
 * There is no live price feed yet, so the fixed rates apply instead of
 * failing closed or inventing a market price.
 */
export async function convertServer(
  initData: string,
  amount: number,
  target: "HONEY" | "GRAM" = "HONEY",
  source: "NCTR" | "HONEY" = "NCTR",
) {
  const user = await telegramIdentity(initData);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Invalid amount.");
  if (target !== "HONEY" && target !== "GRAM") throw new Error("Unknown conversion target.");
  if (source !== "NCTR" && source !== "HONEY") throw new Error("Unknown conversion source.");
  if (target === "HONEY" && source !== "NCTR") throw new Error("HONEY is converted from NCTR only.");
  return saveWithRetry(user.id, (state) => {
    const next = target === "GRAM" ? convertToGram(state, amount, source) : convertCoinsFixed(state, amount);
    if (next === state) throw new Error("Not enough balance to convert.");
    return next;
  });
}

/** Mark the 0.5 TON verification fee paid (called only after a verified TON payment). */
export async function grantFeeServer(userId: number) {
  return saveWithRetry(userId, (state) => (state.feePaid ? state : { ...state, feePaid: true }));
}

/** Grant a 24h 2× forage boost (called only after a verified TON payment). Idempotent per order id. */
export async function grantBoostServer(userId: number, orderId: string) {
  return saveWithRetry(userId, (state) => {
    const orders = state.boostOrders ?? [];
    if (orders.includes(orderId)) return state;
    return { ...state, boostUntil: Date.now() + 24 * 60 * 60 * 1000, boostOrders: [...orders, orderId] };
  });
}

/** Record a withdrawal request as pending. Execution is manual — see module doc. */
export async function requestWithdrawalServer(
  initData: string,
  asset: "NCTR" | "HONEY" | "GRAM",
  amount: number,
  address: string,
) {
  const user = await telegramIdentity(initData);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Invalid amount.");
  if (!/^UQ[A-Za-z0-9_-]{46}$/.test(address) && !/^EQ[A-Za-z0-9_-]{46}$/.test(address)) {
    throw new Error("Invalid TON wallet address.");
  }
  const id = `wd-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  return saveWithRetry(user.id, (state) => {
    const balance = asset === "NCTR" ? state.coins : asset === "HONEY" ? state.honey : (state.gram ?? 0);
    if (amount > balance) throw new Error("Amount exceeds your balance.");
    const reqs = state.withdrawalRequests ?? [];
    return {
      ...state,
      withdrawalRequests: [...reqs, { id, asset, amount, address, status: "pending" as const, createdAt: Date.now() }],
    };
  });
}

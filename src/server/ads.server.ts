/**
 * Server-only rewarded-ads crediting (Adsgram).
 *
 * Two halves, both server-side — the client never credits an ad view:
 *
 * 1. Reward URL callback (recordAdRewardServer): Adsgram fires a GET to
 *    /api/hive-ads-reward?userid=[userId]&key=<secret> after a user
 *    watches a rewarded ad to the end. The URL is configured in the
 *    Adsgram publisher dashboard (block settings → Reward URL). The
 *    `key` is a shared secret (Vercel env ADSGRAM_REWARD_SECRET) that
 *    only the HIVE server and the Adsgram dashboard know — without it
 *    the callback is rejected, so nobody can farm ad views by hitting
 *    the endpoint directly.
 * 2. Claim (claimAdViewServer): after the ad finishes, the client asks
 *    the server (signed initData) to consume one confirmed view into
 *    adsWatched. If the provider callback has not landed yet, the claim
 *    fails with a retryable message — the client retries once after a
 *    few seconds. Each confirmed view is consumed exactly once.
 *
 * Until the Adsgram account / block / Reward URL exist, both halves fail
 * closed: no ad views are ever faked or credited.
 */
import { saveWithRetry, telegramIdentity } from "./identity.server.js";
import { claimAdView, recordAdConfirmation } from "../lib/economy.js";

/** Adsgram Reward URL callback — record one confirmed ad view. */
export async function recordAdRewardServer(userId: number, key: string) {
  const secret = process.env["ADSGRAM_REWARD_SECRET"] ?? "";
  if (!secret) {
    throw new Error("Ads reward callback is not configured on the server.");
  }
  if (!key || key !== secret) {
    throw new Error("Invalid reward callback key.");
  }
  if (!Number.isFinite(userId) || userId <= 0) {
    throw new Error("Invalid user id.");
  }
  return saveWithRetry(userId, (s) => recordAdConfirmation(s));
}

/** Consume one confirmed ad view into adsWatched (signed initData). */
export async function claimAdViewServer(initData: string) {
  const user = await telegramIdentity(initData);
  return saveWithRetry(user.id, (state) => {
    const next = claimAdView(state);
    if (next === state) {
      throw new Error(
        "Ad view not confirmed yet — the ad network confirms in a few seconds. Tap Watch again.",
      );
    }
    return next;
  });
}

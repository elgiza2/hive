/**
 * GET /api/hive-ads-reward — Adsgram Reward URL callback.
 *
 * Configure in the Adsgram publisher dashboard (ad block → Reward URL):
 *   https://hive-elgizanewio-8265.vercel.app/api/hive-ads-reward?userid=[userId]&key=<ADSGRAM_REWARD_SECRET>
 * Adsgram replaces [userId] with the viewer's Telegram id after every
 * rewarded view. The key must match Vercel env ADSGRAM_REWARD_SECRET.
 */
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { recordAdRewardServer } from "../src/server/ads.server.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method !== "GET") {
      res.status(405).json({ ok: false, error: "Method not allowed." });
      return;
    }
    const query = req.query ?? {};
    const userid = Array.isArray(query["userid"]) ? query["userid"][0] : query["userid"];
    const key = Array.isArray(query["key"]) ? query["key"][0] : query["key"];
    const userId = Number(typeof userid === "string" ? userid : "");
    await recordAdRewardServer(userId, typeof key === "string" ? key : "");
    res.status(200).json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong.";
    const status = /not configured/i.test(message) ? 503 : /Invalid reward callback key/i.test(message) ? 403 : 400;
    res.status(status).json({ ok: false, error: message });
  }
}

/**
 * POST /api/hive-forage — foraging actions (server-side).
 *
 * One function for the three foraging calls (Vercel Hobby allows 12
 * Serverless Functions per deployment). Body: { initData, action }.
 *   action "start" — start a foraging session.
 *   action "claim" — claim a finished foraging session.
 *   action "petal" — claim the daily free petal.
 */
import { hiveHandler, requireInitData } from "./_lib.js";
import { claimForageServer, startForageServer } from "../src/server/forage.server.js";
import { claimDailyPetalServer } from "../src/server/honeyjar.server.js";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const action = body["action"];
  if (action === "start") return { state: await startForageServer(initData) };
  if (action === "claim") return { state: await claimForageServer(initData) };
  if (action === "petal") return { state: await claimDailyPetalServer(initData) };
  throw new Error("Unknown foraging action.");
});

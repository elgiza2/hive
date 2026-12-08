/**
 * POST /api/hive-convert — convert at the fixed rates. Default (no target):
 * NCTR → HONEY at 10 NCTR = 1 HONEY. With target "GRAM": NCTR → GRAM at
 * 10 NCTR = 1 GRAM, or HONEY → GRAM at 1 HONEY = 1 GRAM (source "HONEY").
 */
import { hiveHandler, requireInitData } from "./_lib.js";
import { convertServer } from "../src/server/player.server.js";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const amount = Number(body["amount"]);
  const target = body["target"] === "GRAM" ? "GRAM" : "HONEY";
  const source = body["source"] === "HONEY" ? "HONEY" : "NCTR";
  const state = await convertServer(initData, amount, target, source);
  return { state };
});

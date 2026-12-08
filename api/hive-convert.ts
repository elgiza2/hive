/** POST /api/hive-convert — convert NCTR → HONEY at the fixed rate of 10 NCTR = 1 HONEY. */
import { hiveHandler, requireInitData } from "./_lib.js";
import { convertServer } from "../src/server/player.server.js";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const amount = Number(body["amount"]);
  const state = await convertServer(initData, amount);
  return { state };
});

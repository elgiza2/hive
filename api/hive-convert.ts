/** POST /api/hive-convert — convert NCTR → HONEY at live prices (fails closed without a price feed). */
import { hiveHandler, requireInitData } from "./_lib.js";
import { convertServer } from "../src/server/player.server.js";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const amount = Number(body["amount"]);
  const state = await convertServer(initData, amount);
  return { state };
});

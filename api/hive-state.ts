/** POST /api/hive-state — load the signed-in player's server state. */
import { hiveHandler, requireInitData } from "./_lib.js";
import { loadPlayerServer } from "../src/server/player.server.js";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const startParam = typeof body["startParam"] === "string" ? body["startParam"] : undefined;
  const state = await loadPlayerServer(initData, startParam);
  return { state };
});

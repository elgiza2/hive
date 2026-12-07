/** POST /api/hive-mission — complete a mission the server can verify. */
import { hiveHandler, requireInitData } from "./_lib.js";
import { completeMissionServer } from "../src/server/player.server.js";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const missionId = body["missionId"];
  if (typeof missionId !== "string" || !missionId) throw new Error("Unknown mission.");
  const state = await completeMissionServer(initData, missionId);
  return { state };
});

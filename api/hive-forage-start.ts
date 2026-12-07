/** POST /api/hive-forage-start — start a foraging session (server-side). */
import { hiveHandler, requireInitData } from "./_lib.js";
import { startForageServer } from "../src/server/forage.server.js";

export default hiveHandler(async (body) => {
  const state = await startForageServer(requireInitData(body));
  return { state };
});

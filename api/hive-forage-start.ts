/** POST /api/hive-forage-start — start a foraging session (server-side). */
import { hiveHandler, requireInitData } from "./_lib";
import { startForageServer } from "../src/server/forage.server";

export default hiveHandler(async (body) => {
  const state = await startForageServer(requireInitData(body));
  return { state };
});

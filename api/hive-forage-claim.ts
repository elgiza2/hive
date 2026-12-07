/** POST /api/hive-forage-claim — claim a finished foraging session (server-side). */
import { hiveHandler, requireInitData } from "./_lib.js";
import { claimForageServer } from "../src/server/forage.server.js";

export default hiveHandler(async (body) => {
  const state = await claimForageServer(requireInitData(body));
  return { state };
});

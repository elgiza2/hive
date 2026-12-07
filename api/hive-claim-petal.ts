/** POST /api/hive-claim-petal — claim the daily free petal (server-side). */
import { hiveHandler, requireInitData } from "./_lib.js";
import { claimDailyPetalServer } from "../src/server/honeyjar.server.js";

export default hiveHandler(async (body) => {
  const state = await claimDailyPetalServer(requireInitData(body));
  return { state };
});

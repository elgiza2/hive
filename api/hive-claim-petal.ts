/** POST /api/hive-claim-petal — claim the daily free petal (server-side). */
import { hiveHandler, requireInitData } from "./_lib";
import { claimDailyPetalServer } from "../src/server/honeyjar.server";

export default hiveHandler(async (body) => {
  const state = await claimDailyPetalServer(requireInitData(body));
  return { state };
});

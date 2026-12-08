/** POST /api/hive-watch-ad — claim one Adsgram-confirmed ad view into adsWatched. */
import { hiveHandler, requireInitData } from "./_lib.js";
import { claimAdViewServer } from "../src/server/ads.server.js";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const state = await claimAdViewServer(initData);
  return { state };
});

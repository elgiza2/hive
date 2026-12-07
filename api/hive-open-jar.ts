/** POST /api/hive-open-jar — open a honey jar; the roll happens only on the server. */
import { hiveHandler, requireInitData } from "./_lib";
import { openHoneyJarServer } from "../src/server/honeyjar.server";
import type { JarTier } from "../src/lib/honeyjar";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const jar = body["jar"];
  if (jar !== "clover" && jar !== "wildflower" && jar !== "royal") {
    throw new Error("Unknown jar.");
  }
  const result = await openHoneyJarServer(initData, jar as JarTier);
  return result;
});

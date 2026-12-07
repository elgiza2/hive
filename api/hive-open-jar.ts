/** POST /api/hive-open-jar — open a honey jar; the roll happens only on the server. */
import { hiveHandler, requireInitData } from "./_lib.js";
import { openHoneyJarServer } from "../src/server/honeyjar.server.js";
import type { JarTier } from "../src/lib/honeyjar.js";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const jar = body["jar"];
  if (jar !== "clover" && jar !== "wildflower" && jar !== "royal") {
    throw new Error("Unknown jar.");
  }
  const result = await openHoneyJarServer(initData, jar as JarTier);
  return result;
});

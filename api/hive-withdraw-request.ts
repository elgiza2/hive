/** POST /api/hive-withdraw-request — record a manual withdrawal request as pending. */
import { hiveHandler, requireInitData } from "./_lib.js";
import { requestWithdrawalServer } from "../src/server/player.server.js";

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const asset = body["asset"];
  const amount = Number(body["amount"]);
  const address = body["address"];
  if (asset !== "NCTR" && asset !== "HONEY" && asset !== "GRAM") throw new Error("Unknown asset.");
  if (typeof address !== "string" || !address) throw new Error("Invalid TON wallet address.");
  const state = await requestWithdrawalServer(initData, asset, amount, address);
  return { state };
});

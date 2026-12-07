/**
 * POST /api/hive-verify-payment — verify a paid order against the TON
 * chain and grant it idempotently. Grants nothing when no matching
 * transaction exists yet.
 */
import { hiveHandler, requireInitData } from "./_lib.js";
import { verifyAndGrantOrder, type OrderKind } from "../src/server/tonpay.server.js";

const KINDS = new Set(["pack", "petals", "boost", "fee"]);

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const rawKind = body["kind"];
  const orderId = body["orderId"];
  if (typeof rawKind !== "string" || typeof orderId !== "string" || !orderId) {
    throw new Error("Unknown order.");
  }
  const kind = (
    KINDS.has(rawKind) || rawKind.startsWith("bee:") ? rawKind : ""
  ) as OrderKind;
  if (!kind) throw new Error("Unknown product.");
  const state = await verifyAndGrantOrder(initData, kind, orderId);
  return { state };
});

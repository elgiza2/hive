/**
 * POST /api/hive-pay — create a payment order. Returns the server-frozen
 * quote (merchant wallet, TON amount, comment = order id) for the client
 * to pay with TON Connect. No money moves here; the grant happens only in
 * /api/hive-verify-payment after the chain confirms the transaction.
 */
import { hiveHandler, requireInitData } from "./_lib.js";
import { merchantWallet, quoteOrder, type OrderKind } from "../src/server/tonpay.server.js";
import { telegramIdentity } from "../src/server/identity.server.js";

const KINDS = new Set(["pack", "petals", "boost", "fee"]);

export default hiveHandler(async (body) => {
  const initData = requireInitData(body);
  const user = await telegramIdentity(initData);
  const rawKind = body["kind"];
  if (typeof rawKind !== "string") throw new Error("Unknown product.");
  const kind = (
    KINDS.has(rawKind) || rawKind.startsWith("bee:") ? rawKind : ""
  ) as OrderKind;
  if (!kind) throw new Error("Unknown product.");
  const wallet = merchantWallet();
  const quote = quoteOrder(kind, user.id);
  return { ...quote, merchantWallet: wallet };
});

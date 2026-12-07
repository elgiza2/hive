/** TON payment helpers for the client. Amounts and order ids always come from the server quote. */
import { beginCell } from "@ton/core";

/** TON → nanotons, as a decimal string (TON Connect wants integer nanotons). */
export const tonToNanoString = (ton: number): string => BigInt(Math.round(ton * 1e9)).toString();

/**
 * Build a TON text-comment payload (base64 BoC) for a transaction message.
 * Standard text comment: 32 zero bits + UTF-8 string.
 */
export const commentPayload = (comment: string): string =>
  beginCell().storeUint(0, 32).storeStringTail(comment).endCell().toBoc().toString("base64");

/** Order ids the server issues look like `hive-<kind>-<userId>-<uuid>`. */
export const isHiveOrderId = (orderId: string): boolean =>
  /^hive-(.+)-(\d+)-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.test(orderId);

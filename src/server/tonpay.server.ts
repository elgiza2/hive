/**
 * Server-only TON payment verification. The client never decides an order
 * is paid: it sends a transaction to the merchant wallet, and this module
 * checks the chain (TON Center public API) for a matching transaction —
 * right destination, right amount, order id in the comment, unused tx id —
 * then grants idempotently via the existing server grant functions.
 *
 * Order ids are unique per order and embed the Telegram user id, so a
 * transaction can only ever satisfy its own order. Grants are idempotent
 * on the order id itself (shopPetalsGranted / bee boc / fee flag), so a
 * replayed verification can never double-credit.
 */
import { readPlayer, saveWithRetry, telegramIdentity } from "./identity.server.js";
import { grantBeePurchase, grantShopPetals, shopPriceTon } from "./shop.server.js";
import { grantBoostServer, grantFeeServer } from "./player.server.js";
import { BEES_FOR_SALE, WITHDRAWAL_FEE } from "../lib/economy.js";

export const merchantWallet = (): string => {
  const wallet = process.env["HIVE_MERCHANT_WALLET"] ?? "";
  if (!wallet) throw new Error("Payments are not configured yet (merchant wallet missing).");
  return wallet;
};

/** Order kinds the client can pay for. `bee:<beeId>` buys a collectible bee. */
export type OrderKind = "pack" | "petals" | "boost" | `bee:${string}` | "fee";

export interface OrderQuote {
  orderId: string;
  amountTon: number;
  comment: string;
}

/** Server-frozen quote for one order. The amount comes only from server prices. */
export function quoteOrder(kind: OrderKind, userId: number): OrderQuote {
  const orderId = `hive-${kind}-${userId}-${crypto.randomUUID()}`;
  let amountTon: number;
  if (kind === "fee") amountTon = WITHDRAWAL_FEE;
  else if (kind.startsWith("bee:")) {
    const bee = BEES_FOR_SALE.find((b) => b.id === kind.slice(4));
    if (!bee) throw new Error("Unknown bee.");
    amountTon = bee.priceTon;
  } else {
    amountTon = shopPriceTon(kind);
  }
  return { orderId, amountTon, comment: orderId };
}

interface TonTx {
  txId: string;
  destination: string;
  valueNano: bigint;
  comment: string;
}

/** Fetch recent inbound transactions to the merchant wallet from TON Center. */
async function fetchMerchantTxs(wallet: string): Promise<TonTx[]> {
  const url = `https://toncenter.com/api/v2/getTransactions?address=${encodeURIComponent(wallet)}&limit=100`;
  let res: Response;
  try {
    res = await fetch(url, { headers: { accept: "application/json" } });
  } catch {
    throw new Error("Payment verification is temporarily unavailable — try again in a minute.");
  }
  if (res.status === 429) {
    throw new Error("Payment verification is rate-limited — try again in a minute.");
  }
  if (!res.ok) throw new Error("Payment verification is temporarily unavailable — try again in a minute.");
  const body = (await res.json()) as {
    ok?: boolean;
    result?: Array<{
      transaction_id?: { lt?: string; hash?: string };
      in_msg?: { destination?: string; value?: string; message?: string };
    }>;
  };
  if (!body.ok || !Array.isArray(body.result)) {
    throw new Error("Payment verification is temporarily unavailable — try again in a minute.");
  }
  return body.result.flatMap((tx) => {
    const msg = tx.in_msg;
    if (!msg || !msg.destination || !msg.value) return [];
    return [
      {
        txId: `${tx.transaction_id?.lt ?? ""}:${tx.transaction_id?.hash ?? ""}`,
        destination: msg.destination,
        valueNano: BigInt(msg.value),
        comment: msg.message ?? "",
      },
    ];
  });
}

const tonToNano = (ton: number): bigint => BigInt(Math.round(ton * 1e9));

/**
 * Verify a paid order against the chain and grant it. Returns the fresh
 * player state. Throws (without granting) when no matching transaction is
 * found yet, when the merchant wallet is missing, or when verification is
 * unavailable.
 */
export async function verifyAndGrantOrder(initData: string, kind: OrderKind, orderId: string) {
  const user = await telegramIdentity(initData);
  const wallet = merchantWallet();
  if (!orderId.startsWith(`hive-${kind}-${user.id}-`)) {
    throw new Error("This order does not belong to your account.");
  }
  const expectedAmount =
    kind === "fee"
      ? WITHDRAWAL_FEE
      : kind.startsWith("bee:")
        ? (BEES_FOR_SALE.find((b) => b.id === kind.slice(4))?.priceTon ?? NaN)
        : shopPriceTon(kind);
  if (!Number.isFinite(expectedAmount)) throw new Error("Unknown product.");

  const { state } = await readPlayer(user.id);
  const used = state.usedTxIds ?? [];
  const txs = await fetchMerchantTxs(wallet);
  const match = txs.find(
    (tx) => tx.destination === wallet && tx.comment === orderId && tx.valueNano >= tonToNano(expectedAmount),
  );
  if (!match) {
    throw new Error("Payment not found on-chain yet — wait a few seconds and tap Verify again.");
  }
  if (used.includes(match.txId)) return state; // already granted for this tx

  const random01 = (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 4294967296;
  if (kind === "fee") await grantFeeServer(user.id);
  else if (kind === "boost") await grantBoostServer(user.id, orderId);
  else if (kind === "pack" || kind === "petals") await grantShopPetals(orderId, kind, user.id, random01);
  else if (kind.startsWith("bee:")) await grantBeePurchase(initData, kind.slice(4), orderId);

  const { state: fresh } = await readPlayer(user.id);
  await saveWithRetry(user.id, (s) => {
    const list = s.usedTxIds ?? [];
    return list.includes(match.txId) ? s : { ...s, usedTxIds: [...list, match.txId] };
  });
  return fresh;
}

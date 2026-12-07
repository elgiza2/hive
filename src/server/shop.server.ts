/**
 * Server-only shop delivery. Paid orders are delivered atomically from
 * server-verified TON events with order-specific comments and unique event
 * IDs — never from wallet submission alone. Mirrors STONE's shop.server.ts.
 *
 * Order shape (recorded by the TON payment watcher):
 *   { id: string (unique TON event id), product: "pack" | "petals" | "boost",
 *     ton: number, boc: string, userId: number }
 */
import { saveWithRetry, telegramIdentity } from "./identity.server.js";
import { packPetals, SHOP_PRODUCTS } from "../lib/shop.js";
import { BEES_FOR_SALE, recordBeePurchase } from "../lib/economy.js";

/** Idempotent: convert a confirmed mystery-pack / petal-pack order into petals. */
export async function grantShopPetals(orderId: string, product: "pack" | "petals", userId: number, random01: number): Promise<number> {
  const petals = product === "pack" ? packPetals(random01) : 5;
  let granted = 0;
  await saveWithRetry(userId, (state) => {
    if (state.shopPetalsGranted.includes(orderId)) return state;
    granted = petals;
    return { ...state, petals: state.petals + petals, shopPetalsGranted: [...state.shopPetalsGranted, orderId] };
  });
  return granted;
}

/** Idempotent: record a confirmed Bee purchase (server-verified TON event). */
export async function grantBeePurchase(
  initData: string,
  beeId: string,
  orderId: string,
): Promise<boolean> {
  const user = await telegramIdentity(initData);
  const bee = BEES_FOR_SALE.find((b) => b.id === beeId);
  if (!bee) throw new Error("Unknown bee.");
  let recorded = false;
  await saveWithRetry(user.id, (state) => {
    const next = recordBeePurchase(state, { beeId, submittedAt: Date.now(), boc: orderId });
    recorded = next !== state;
    return next;
  });
  return recorded;
}

/** Server-frozen price for a product id (the client never sets the amount). */
export const shopPriceTon = (productId: string): number => {
  const product = SHOP_PRODUCTS.find((p) => p.id === productId);
  if (!product) throw new Error("Unknown product.");
  return product.ton;
};

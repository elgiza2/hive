/**
 * GET /api/hive-config — public app config. Returns only booleans for
 * secret presence and public values (merchant wallet, prices). Never
 * returns a secret.
 */
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { SHOP_PRODUCTS } from "../src/lib/shop.js";
import { BEES_FOR_SALE, WITHDRAWAL_FEE } from "../src/lib/economy.js";

export default function handler(_req: VercelRequest, res: VercelResponse) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const merchantWallet = process.env["HIVE_MERCHANT_WALLET"] ?? "";
  res.status(200).json({
    ok: true,
    merchantWallet: merchantWallet || null,
    merchantConfigured: Boolean(merchantWallet),
    botConfigured: Boolean(process.env["TELEGRAM_BOT_TOKEN"]),
    botUsername: process.env["HIVE_BOT_USERNAME"] || null,
    adsgramBlockId: process.env["ADSGRAM_BLOCK_ID"] || null,
    adsConfigured: Boolean(process.env["ADSGRAM_BLOCK_ID"]),
    supabaseConfigured: Boolean(process.env["SUPABASE_URL"] && process.env["SUPABASE_SERVICE_ROLE_KEY"]),
    feeTon: WITHDRAWAL_FEE,
    products: SHOP_PRODUCTS.map((p) => ({ id: p.id, ton: p.ton })),
    bees: BEES_FOR_SALE.map((b) => ({ id: b.id, priceTon: b.priceTon })),
  });
}

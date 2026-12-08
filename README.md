# HIVE — Forage Nectar. Open Honey Jars.

A Telegram Mini App bee world. Same architecture family as STONE (Hamza's
own code), completely new idea, currency, and design.

- **App:** HIVE — a bee colony on Telegram.
- **Currency:** NECTAR, symbol **NCTR** (uncommon, like FLINT was).
- **Daily loop:** foraging sessions (2h, +0.5 NCTR free, 2.5/day cap) →
  1 free petal/day → honey jars pay NCTR (20/day cap).
- **Honey jars:** Clover (1 petal), Wildflower (3), Royal Jelly (5).
  Odds Common 55% / Rare 30% / Epic 12% / Legendary 3%. Rolls are
  server-side only.
- **Shop:** mystery petal pack 0.2 TON, petal pack 0.1 TON, forage boost
  0.5 TON, 9 collectible Bees (1–50 TON, +0.5 NCTR/session each).
- **Wallet:** NCTR → HONEY conversion, NCTR/HONEY → GRAM conversion,
  withdrawal fee **0.5 TON**, checklist fee → bee → ads → balance → ready.
  GRAM is a second withdrawable unit (10 NCTR = 1 GRAM, 1 HONEY = 1 GRAM);
  GRAM withdrawals are recorded as pending manual payout requests, like
  HONEY — no automatic payout exists yet.
- **Design:** Hamza's reference — near-black, bold diagonal sunset bands
  (orange → red → yellow), film grain, huge condensed type, white
  geometric flower mark (four rounded petals + dark circle + sparkle).

## Stack

Vite + React 19 + TypeScript + Tailwind v4, TanStack Router (code-based)
+ React Query, Supabase JS, TON Connect UI, lucide-react, Vitest.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # vitest
npm run build    # tsc + vite build
```

## Live

- **Production:** https://hive-elgizanewio-8265.vercel.app (public — Vercel
  Authentication is off so Telegram can open it).
- **Repo:** https://github.com/elgiza2/hive — `main`, auto-deploys to Vercel.
- **Supabase:** project HIVE (`znuwxsgfvbskiaojpicr`, eu-central-1);
  `hive_players` + `hive_save_state` live. Server env on Vercel:
  `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_URL`, `HIVE_MERCHANT_WALLET`.

## Real wiring (v0.3)

- **Server:** Vercel Serverless Functions in `api/` over `src/server/*.ts`
  (same code, no Supabase CLI on this VM). The server owns all balances:
  state load, forage start/claim, daily petal, jar rolls, verified
  missions, conversion, payment orders + on-chain verification, withdrawal
  requests. The app FAILS CLOSED without `TELEGRAM_BOT_TOKEN` — demo mode
  (localStorage, client rolls) exists only with no Telegram initData.
- **Payments:** TON Connect → merchant wallet
  `UQAp1QxnLJ2z44IooUovvtVShw7hJBEdxCRV3RlbCYC3D8qj` (same as STONE);
  the server verifies each transaction on-chain (TON Center) before
  granting anything, idempotent on the order id. Fee 0.5 TON checkout is
  real. Withdrawals are recorded as pending manual payout requests —
  no automatic TON payouts exist yet.

## Setup still needed (Hamza)

1. **Telegram bot + Mini App** — create the bot in BotFather, set
   `TELEGRAM_BOT_TOKEN` and `HIVE_BOT_USERNAME` on Vercel, set the Mini
   App URL to the deployed origin and add the menu button. Until the bot
   token exists, every server call fails closed and no real user can load
   a hive.
2. **Adsgram rewarded ads** — create a publisher account at
   https://partner.adsgram.ai, create a Reward ad block for the HIVE
   Mini App, then set `ADSGRAM_BLOCK_ID` on Vercel (production) and set
   the block's Reward URL to
   `https://hive-elgizanewio-8265.vercel.app/api/hive-ads?userid=[userId]&key=<ADSGRAM_REWARD_SECRET>`
   with `ADSGRAM_REWARD_SECRET` set on Vercel to the same secret. Until
   then the Watch Ad button fails closed ("Ads are being connected") and
   no ad view is ever credited — nothing is faked.
3. **Payout process** — decide how manual withdrawal requests are paid
   out (from the merchant wallet) and by whom.

NCTR → HONEY conversion is a fixed rate (10 NCTR = 1 HONEY) — no price
feed needed. GRAM conversion is the same fixed value: 10 NCTR = 1 GRAM,
1 HONEY = 1 GRAM. The $20 welcome gift is flat: 200 NCTR (= 20 HONEY),
granted server-side once on first load.

## Rules

See `AGENTS.md`. Never commit secrets. Balances are server-owned; the
client never credits NCTR. No money is spent by this repo on its own.

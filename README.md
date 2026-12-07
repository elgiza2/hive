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
- **Wallet:** NCTR → HONEY conversion, withdrawal fee **0.5 TON**,
  checklist fee → bee → ads → balance → ready.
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

## Setup still needed (Hamza)

1. **Supabase project** — create it, run `supabase/migrations/001_hive.sql`
   (table `hive_players` + `hive_save_state` RPC), then fill `.env`
   (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`) and the server
   secrets (`SUPABASE_SERVICE_ROLE_KEY`, `TELEGRAM_BOT_TOKEN`,
   `HIVE_MERCHANT_WALLET`). Until then the app runs in local/demo mode
   (state in localStorage, rolls client-side for demo only).
2. **Telegram bot + Mini App** — create the bot in BotFather, set the Mini
   App URL to the deployed origin.
3. **GitHub repo + Vercel deploy** — create the repo, push, connect to
   Vercel, then set the real origin in `src/lib/tonconnect.ts`
   (`PUBLISHED_APP_ORIGIN`) and `public/tonconnect-manifest.json`.

## Rules

See `AGENTS.md`. Never commit secrets. Balances are server-owned; the
client never credits NCTR. No money is spent by this repo on its own.

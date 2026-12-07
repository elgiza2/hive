# HIVE — house rules

- Repo: https://github.com/elgiza2/hive (main). Vercel project `hive`
  (prj_lz6TFfTCHIlDkxo0xNTj5tv43r6f), production
  https://hive-elgizanewio-8265.vercel.app. Pushes go through the GitHub
  connector snapshot-push procedure; binary assets go through the GitHub
  web UI. Never touch `~/workspace/utya-miner`, Ceyo, or any other repo
  from here.
- Never commit secrets (`.env`, bot tokens, service-role keys). Env
  placeholders only — see `.env.example`.
- Server runtime: Vercel Serverless Functions in `api/` (Node) over the
  existing `src/server/*.ts` modules. No Supabase CLI/Docker on this VM,
  so Edge Functions are not deployable from here — the Vercel adapter runs
  the same server code (identity HMAC, server rolls, optimistic-concurrency
  RPC, idempotent grants).
- Reward balances are server-owned. Rolls and credits happen only in
  `src/server/*.ts` with signed Telegram initData and optimistic-concurrency
  saves. Client rolls exist for demo mode only (no initData = local dev).
  The app FAILS CLOSED without TELEGRAM_BOT_TOKEN — never silently fall
  back to demo rolls for a real Telegram user.
- Payments are real: TON Connect sends to HIVE_MERCHANT_WALLET
  (UQAp1QxnLJ2z44IooUovvtVShw7hJBEdxCRV3RlbCYC3D8qj, same as STONE);
  grants happen only after on-chain verification (toncenter) with unique
  order ids. Paid deliveries come only from server-verified TON events.
- Withdrawal fee collection stays disabled when payout fulfillment is
  unavailable — the UI must never sell a guaranteed unlock. Withdrawals
  are recorded as pending manual payout requests until an automatic payout
  process exists.
- All art is bundled in `src/assets/` as `.webp`. No `__l5e` pointers, no
  external hotlinks.
- All art is bundled in `src/assets/` as `.webp`. No `__l5e` pointers, no
  external hotlinks.
- Visual language (Hamza's reference): near-black background, bold diagonal
  sunset bands (orange → red → yellow), film grain, huge condensed
  typography, white geometric flower mark. Amber + charcoal — never STONE's
  red poster.
- Keep the HIVE name, NECTAR (NCTR) currency, and bee theme. The flower
  mark is the brand logo (`src/components/FlowerMark.tsx`).

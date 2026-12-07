# HIVE — house rules

- New project, no remote yet. Do NOT push, deploy, or create a GitHub repo
  without Hamza's explicit approval. Never touch `~/workspace/utya-miner`,
  Ceyo, or any other repo from here.
- Never commit secrets (`.env`, bot tokens, service-role keys). Env
  placeholders only — see `.env.example`.
- Reward balances are server-owned. Rolls and credits happen only in
  `src/server/*.ts` (Supabase Edge Functions) with signed Telegram initData
  and optimistic-concurrency saves. Client rolls exist for demo mode only.
- Wallet submissions are pending payments, not verified ownership or
  withdrawal eligibility. Paid deliveries come only from server-verified
  TON events with unique event IDs.
- Withdrawal fee collection stays disabled when payout fulfillment is
  unavailable — the UI must never sell a guaranteed unlock.
- All art is bundled in `src/assets/` as `.webp`. No `__l5e` pointers, no
  external hotlinks.
- Visual language (Hamza's reference): near-black background, bold diagonal
  sunset bands (orange → red → yellow), film grain, huge condensed
  typography, white geometric flower mark. Amber + charcoal — never STONE's
  red poster.
- Keep the HIVE name, NECTAR (NCTR) currency, and bee theme. The flower
  mark is the brand logo (`src/components/FlowerMark.tsx`).

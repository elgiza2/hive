/**
 * HIVE core economy — the bee-world mirror of STONE's mining.ts.
 * Players earn NECTAR (NCTR) by foraging (daily sessions), opening honey
 * jars with petals, finishing missions, and inviting friends. NECTAR
 * converts to HONEY (the withdrawable unit) at the fixed rate of
 * 10 NCTR = 1 HONEY, then withdraws in TON. Pure functions so they can
 * be tested.
 *
 * Server-owned rule (same as STONE): balances are owned by the server.
 * These client-side helpers are for the local/demo state only; the real
 * credit happens in src/server/*.ts and is never trusted from the client.
 */

export const COIN_SYMBOL = "NCTR";
/** Full name of the in-game currency. The app is HIVE; the currency is NECTAR (NCTR). */
export const COIN_NAME = "NECTAR";
/** Withdrawable converted unit. */
export const CONVERTED_SYMBOL = "HONEY";

export const SESSION_MS = 2 * 60 * 60 * 1000; // one foraging session = 2h
export const FREE_SESSION_REWARD = 0.5; // NCTR per free session (no hive upgrades)
export const DAILY_FREE_CAP = 2.5; // NCTR per day without upgrades

// Rewards are priced in USD and paid in NCTR at the live price.
/** Free NCTR gift every player receives once (server-granted, in-app balance only). */
export const FREE_GIFT_NCTR = 100;
export const MIN_WELCOME_USD = 20;
export const DEFAULT_ACCOUNT_YEARS = 4;
export const WELCOME_USD = 44; // Default 4-year account reward; actual reward scales by Telegram account age (> $20).
export const MISSION_USD = 5;
export const REFERRAL_USD = 7;

export const MIN_WITHDRAWAL = 150; // NCTR only; HONEY needs just a positive balance.
export const WITHDRAWAL_FEE = 0.5; // TON, paid by the user first
export const WITHDRAWAL_REFERRALS = 3; // friends to invite after paying the fee
export const WITHDRAWAL_ADS = 2; // ads to watch after invites (or a hive upgrade)

const TELEGRAM_ID_MILELUMIS: readonly [number, number][] = [
  [100_000_000, 12],
  [250_000_000, 11],
  [400_000_000, 10],
  [600_000_000, 9],
  [850_000_000, 8],
  [1_150_000_000, 7],
  [1_650_000_000, 6],
  [2_300_000_000, 5],
  [5_200_000_000, 4],
  [6_400_000_000, 3],
  [7_400_000_000, 2],
];

/** Estimate how many years a Telegram account has existed from its monotonically assigned user ID. */
export const estimateTelegramAccountYears = (telegramId?: number | null): number => {
  if (telegramId == null || !Number.isFinite(telegramId) || telegramId <= 0) return DEFAULT_ACCOUNT_YEARS;
  for (const [maxId, years] of TELEGRAM_ID_MILELUMIS) {
    if (telegramId <= maxId) return years;
  }
  return 1;
};

/** USD welcome reward based on Telegram account age; always strictly above $20. */
export const accountAgeRewardUsd = (years: number): number => {
  const clamped = Math.max(1, Math.min(12, Math.floor(Number.isFinite(years) ? years : DEFAULT_ACCOUNT_YEARS)));
  return MIN_WELCOME_USD + clamped * 6;
};

/** NCTR per TON of hive upgrade bought. */
export const HIVE_REWARD_PER_TON = 0.5;

/** The 9 collectible Bees. Ids keep the `bee-N` form so earlier purchases still count. */
const BEES: readonly [string, string, number][] = [
  ["Scout Bee", "Common", 1], ["Worker Bee", "Common", 3], ["Dancer Bee", "Uncommon", 5],
  ["Guardian Bee", "Uncommon", 8], ["Blossom Bee", "Rare", 12], ["Storm Bee", "Rare", 18],
  ["Sage Bee", "Epic", 25], ["Ember Bee", "Epic", 35], ["Queen Bee", "Legendary", 50],
];
export const HIVE_COUNT = BEES.length;
export const BEES_FOR_SALE = BEES.map(([name, rarity, priceTon], index) => ({
  id: `bee-${index + 1}`,
  name,
  rarity,
  priceTon,
  imageIndex: index,
  sessionReward: priceTon * HIVE_REWARD_PER_TON,
}));
export interface BeePurchase { beeId: string; submittedAt: number; boc: string }

export interface HiveState {
  boostUntil?: number;
  extraAttempts?: number;
  attemptsUsed?: number;
  attemptsDay?: string;
  coins: number; // in-game NCTR balance
  honey: number; // converted HONEY balance (withdrawable)
  sessionStartedAt: number | null;
  foragedToday: number;
  foragedDay: string; // YYYY-MM-DD the foragedToday counter belongs to
  referrals: number;
  adsWatched: number;
  completedMissions: string[];
  welcomeClaimed: boolean;
  welcomeIntroSeen: boolean;
  accountYears: number | null;
  welcomeUsd: number | null;
  feePaid: boolean;
  // Petals & honey jars (the luck-box system).
  petals: number;
  petalsDay: string; // YYYY-MM-DD the daily free petal belongs to
  jarsOpenedToday: number;
  jarsDay: string; // YYYY-MM-DD the jarsOpenedToday/jarsEarnedToday counters belong to
  jarsEarnedToday: number;
  shopPetalsGranted: string[]; // order ids already converted to petals
  beePurchases: BeePurchase[]; // Local wallet submissions, NOT chain-verified payout entitlements.
  // Server-side referral / mission / payment bookkeeping (JSONB, server-owned).
  referredBy?: number | null; // Telegram id of the referrer (set once, server-side)
  referralPaidFor?: number[]; // Telegram ids this player already paid referral rewards for
  lastCheckinDay?: string; // YYYY-MM-DD of the last daily-check-in mission grant
  boostOrders?: string[]; // verified boost order ids already granted
  usedTxIds?: string[]; // TON transaction ids (lt:hash) already used for a grant
  withdrawalRequests?: WithdrawalRequest[]; // pending manual payout requests
}

export interface WithdrawalRequest {
  id: string;
  asset: "NCTR" | "HONEY";
  amount: number;
  address: string;
  status: "pending" | "paid" | "rejected";
  createdAt: number;
}

export const initialHiveState = (now = Date.now()): HiveState => ({
  coins: 0,
  honey: 0,
  sessionStartedAt: null,
  foragedToday: 0,
  foragedDay: dayKey(now),
  referrals: 0,
  adsWatched: 0,
  completedMissions: [],
  welcomeClaimed: false,
  welcomeIntroSeen: false,
  accountYears: null,
  welcomeUsd: null,
  feePaid: false,
  petals: 0,
  petalsDay: dayKey(now),
  jarsOpenedToday: 0,
  jarsDay: dayKey(now),
  jarsEarnedToday: 0,
  shopPetalsGranted: [],
  beePurchases: [],
  referredBy: null,
  referralPaidFor: [],
  lastCheckinDay: "",
  boostOrders: [],
  usedTxIds: [],
  withdrawalRequests: [],
});

export const dayKey = (now: number) => new Date(now).toISOString().slice(0, 10);

/** USD value → NCTR amount at the live NCTR price (4 decimals). */
export const usdToCoins = (usd: number, coinUsd: number | null) =>
  coinUsd && coinUsd > 0 ? Math.floor((usd / coinUsd) * 1e4) / 1e4 : 0;

/** NCTR → HONEY at live prices of both. */
export const coinsToHoney = (coins: number, coinUsd: number | null, honeyUsd: number | null) =>
  coinUsd && honeyUsd && coinUsd > 0 && honeyUsd > 0 ? Math.floor(((coins * coinUsd) / honeyUsd) * 1e6) / 1e6 : 0;

/**
 * Fixed conversion rate: 10 NCTR = 1 HONEY. There is no live price feed
 * yet, so conversion uses this fixed rate (server and demo alike) instead
 * of failing closed or inventing a market price.
 */
export const CONVERT_NCTR_PER_HONEY = 10;

/** Convert `amount` NCTR into HONEY at the fixed 10:1 rate. */
export const convertCoinsFixed = (state: HiveState, amount: number): HiveState => {
  const coins = Math.min(amount, state.coins);
  const honey = Math.floor((coins / CONVERT_NCTR_PER_HONEY) * 1e6) / 1e6;
  if (coins <= 0 || honey <= 0) return state;
  return { ...state, coins: round(state.coins - coins), honey: round(state.honey + honey) };
};

/** Reward available for the next foraging session, limited by what's left of today's cap. */
export const nextSessionReward = (state: HiveState, now = Date.now()) => {
  const today = state.foragedDay === dayKey(now) ? state.foragedToday : 0;
  const boost = hiveSessionReward(state);
  return Math.max(0, Math.min(FREE_SESSION_REWARD * ((state.boostUntil ?? 0) > now ? 2 : 1) + boost, DAILY_FREE_CAP + boost * 12 - today));
};

export const hiveSessionReward = (state: HiveState) =>
  state.beePurchases.reduce((total, purchase) => total + (BEES_FOR_SALE.find((b) => b.id === purchase.beeId)?.sessionReward ?? 0), 0);
export const dailyForageCap = (state: HiveState) => DAILY_FREE_CAP + hiveSessionReward(state) * 12;
export const recordBeePurchase = (state: HiveState, purchase: BeePurchase): HiveState => {
  if (!BEES_FOR_SALE.some((b) => b.id === purchase.beeId) || !purchase.boc || state.beePurchases.some((p) => p.beeId === purchase.beeId || p.boc === purchase.boc)) return state;
  return { ...state, beePurchases: [...state.beePurchases, purchase] };
};

export const sessionProgress = (state: HiveState, now = Date.now()) => {
  if (state.sessionStartedAt == null) return 0;
  return Math.min(1, Math.max(0, (now - state.sessionStartedAt) / SESSION_MS));
};

export const startSession = (state: HiveState, now = Date.now()): HiveState => {
  if (state.sessionStartedAt != null || nextSessionReward(state, now) <= 0) return state;
  return { ...state, sessionStartedAt: now };
};

export const claimSession = (state: HiveState, now = Date.now()): HiveState => {
  if (state.sessionStartedAt == null || sessionProgress(state, now) < 1) return state;
  const sameDay = state.foragedDay === dayKey(now);
  const reward = nextSessionReward(state, now);
  return {
    ...state,
    coins: round(state.coins + reward),
    sessionStartedAt: null,
    foragedToday: round((sameDay ? state.foragedToday : 0) + reward),
    foragedDay: dayKey(now),
  };
};

export const claimWelcome = (state: HiveState, coins: number): HiveState =>
  state.welcomeClaimed || coins <= 0
    ? state
    : { ...state, welcomeClaimed: true, coins: round(state.coins + coins) };

/** Wait for a real price before automatically crediting the age-based welcome balance once. */
export const creditWelcomeBalance = (
  state: HiveState,
  coinUsd: number | null,
  telegramId?: number | null,
): HiveState => {
  const years = state.accountYears ?? estimateTelegramAccountYears(telegramId);
  const usd = state.welcomeUsd ?? accountAgeRewardUsd(years);
  const credited = claimWelcome(state, usdToCoins(usd, coinUsd));
  if (credited === state && state.accountYears === years && state.welcomeUsd === usd) return state;
  return { ...credited, accountYears: years, welcomeUsd: usd };
};

export const completeMission = (state: HiveState, missionId: string, coins: number): HiveState => {
  if (state.completedMissions.includes(missionId) || coins <= 0) return state;
  return {
    ...state,
    coins: round(state.coins + coins),
    completedMissions: [...state.completedMissions, missionId],
  };
};

/** Converts `amount` NCTR into HONEY at the given prices. */
export const convertCoins = (
  state: HiveState,
  amount: number,
  coinUsd: number | null,
  honeyUsd: number | null,
): HiveState => {
  const coins = Math.min(amount, state.coins);
  const honey = coinsToHoney(coins, coinUsd, honeyUsd);
  if (coins <= 0 || honey <= 0) return state;
  return { ...state, coins: round(state.coins - coins), honey: round(state.honey + honey) };
};

export type WithdrawalStep = "fee" | "bee" | "ads" | "balance" | "ready";

export interface WithdrawalCheck {
  balanceOk: boolean;
  feePaid: boolean;
  beeOk: boolean;
  /** Pay first, then own a Bee, invite friends next; a positive balance is required, with no minimum or time window. */
  nextStep: WithdrawalStep;
  allowed: boolean;
}

export const checkWithdrawal = (input: {
  balance: number; // Selected currency amount, NCTR or HONEY
  asset?: typeof COIN_SYMBOL | "HONEY";
  feePaid: boolean;
  referrals: number; // Qualified referrals only: an invited friend counts once their account is verified.
  purchasedBee?: boolean;
  adsWatched?: number;
}): WithdrawalCheck => {
  const adsOk = (input.adsWatched ?? 0) >= WITHDRAWAL_ADS;
  const balanceOk = Number.isFinite(input.balance) && (input.asset === "HONEY" ? input.balance > 0 : input.balance >= MIN_WITHDRAWAL);
  // After the verification fee, owning a Bee is required before withdrawing.
  const beeOk = input.purchasedBee === true;
  const nextStep: WithdrawalStep = !input.feePaid
    ? "fee"
    : !beeOk
      ? "bee"
      : !adsOk
        ? "ads"
        : !balanceOk
          ? "balance"
          : "ready";
  return { balanceOk, feePaid: input.feePaid, beeOk, nextStep, allowed: nextStep === "ready" };
};

// Petals & honey jars. Jar NCTR rewards are capped per UTC day.
export const JAR_DAILY_CAP = 20;

/** One free petal per day. A new day also resets the jar counters. */
export const grantDailyPetal = (state: HiveState, now = Date.now()): HiveState => {
  const today = dayKey(now);
  if (state.petalsDay === today) return state;
  return {
    ...state,
    petals: state.petals + 1,
    petalsDay: today,
    jarsOpenedToday: 0,
    jarsEarnedToday: 0,
    jarsDay: today,
  };
};

/** Spend petals to open a honey jar. Returns state unchanged when there are not enough. */
export const spendPetals = (state: HiveState, cost: number): HiveState =>
  state.petals >= cost ? { ...state, petals: state.petals - cost } : state;

/** Credit a jar reward in NCTR, up to the daily cap. */
export const creditJarReward = (state: HiveState, amount: number, now = Date.now()): HiveState => {
  const sameDay = state.jarsDay === dayKey(now);
  const earned = sameDay ? state.jarsEarnedToday : 0;
  const reward = Math.min(amount, Math.max(0, JAR_DAILY_CAP - earned));
  if (reward <= 0) return state;
  return {
    ...state,
    coins: round(state.coins + reward),
    jarsEarnedToday: round(earned + reward),
    jarsOpenedToday: sameDay ? state.jarsOpenedToday : 0,
    jarsDay: dayKey(now),
  };
};

/** Count one opened jar, resetting the counter on a new day. */
export const recordJarOpened = (state: HiveState, now = Date.now()): HiveState => {
  const sameDay = state.jarsDay === dayKey(now);
  return {
    ...state,
    jarsOpenedToday: (sameDay ? state.jarsOpenedToday : 0) + 1,
    jarsDay: dayKey(now),
  };
};

const round = (n: number) => Math.round(n * 1e9) / 1e9;

/** Round a coin amount the same way the economy helpers do (shared with the server). */
export const roundCoins = round;

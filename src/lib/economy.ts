/**
 * HIVE core economy — the bee-world mirror of STONE's mining.ts.
 * Players earn NECTAR (NCTR) by foraging (daily sessions), opening honey
 * jars with petals, finishing missions, and inviting friends. NECTAR
 * converts to HONEY (the withdrawable unit) at the fixed rate of
 * 10 NCTR = 1 HONEY, and to GRAM at 10 NCTR = 1 GRAM (1 HONEY = 1 GRAM);
 * GRAM is a second withdrawable unit, recorded for manual payout like
 * HONEY. Pure functions so they can be tested.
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
/** Second withdrawable unit: GRAM. 10 NCTR = 1 GRAM, 1 HONEY = 1 GRAM. */
export const GRAM_SYMBOL = "GRAM";

export const SESSION_MS = 2 * 60 * 60 * 1000; // one foraging session = 2h
export const FREE_SESSION_REWARD = 0.5; // NCTR per free session (no hive upgrades)
export const DAILY_FREE_CAP = 2.5; // NCTR per day without upgrades

/**
 * The $20 welcome gift — flat, in HIVE's own currencies, granted once on
 * signup (server-side). $20 = 200 NCTR = 20 HONEY at the fixed rate
 * (10 NCTR = 1 HONEY, so 1 HONEY = $1). No account-age scaling, no live
 * price wait: the old age-scaled, price-waiting system never paid anyone,
 * so it is replaced by this one flat gift.
 */
export const WELCOME_GIFT_USD = 20;
export const WELCOME_GIFT_NCTR = 200;
export const WELCOME_GIFT_HONEY = 20;

export const MIN_WITHDRAWAL = 150; // NCTR only; HONEY needs just a positive balance.
export const WITHDRAWAL_FEE = 0.5; // TON, paid by the user first
export const WITHDRAWAL_REFERRALS = 3; // friends to invite after paying the fee
export const WITHDRAWAL_ADS = 2; // ads to watch after invites (or a hive upgrade)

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
  gram: number; // converted GRAM balance (withdrawable)
  sessionStartedAt: number | null;
  foragedToday: number;
  foragedDay: string; // YYYY-MM-DD the foragedToday counter belongs to
  referrals: number;
  adsWatched: number;
  /** Adsgram-confirmed ad views waiting to be claimed (server-side only). */
  adsPending: number;
  completedMissions: string[];
  welcomeClaimed: boolean;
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
  asset: "NCTR" | "HONEY" | "GRAM";
  amount: number;
  address: string;
  status: "pending" | "paid" | "rejected";
  createdAt: number;
}

export const initialHiveState = (now = Date.now()): HiveState => ({
  coins: 0,
  honey: 0,
  gram: 0,
  sessionStartedAt: null,
  foragedToday: 0,
  foragedDay: dayKey(now),
  referrals: 0,
  adsWatched: 0,
  adsPending: 0,
  completedMissions: [],
  welcomeClaimed: false,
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

/** Fixed conversion rate: 10 NCTR = 1 HONEY. There is no live price feed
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

/** Fixed conversion rate into GRAM: 10 NCTR = 1 GRAM, 1 HONEY = 1 GRAM.
 * GRAM is worth the same as HONEY (both withdrawable at the same value);
 * it exists as a second withdrawable unit, not a new price. No live price
 * feed: the fixed rates apply server and demo alike. */
export const CONVERT_NCTR_PER_GRAM = 10;
export const CONVERT_HONEY_PER_GRAM = 1;

/** Convert `amount` of `source` (NCTR or HONEY) into GRAM at the fixed
 * rate. Capped at the source balance; rejects 0/negative amounts and
 * amounts too small to make any GRAM by returning the state unchanged. */
export const convertToGram = (state: HiveState, amount: number, source: "NCTR" | "HONEY" = "NCTR"): HiveState => {
  const available = source === "NCTR" ? state.coins : state.honey;
  const spent = Math.min(amount, available);
  const rate = source === "NCTR" ? CONVERT_NCTR_PER_GRAM : CONVERT_HONEY_PER_GRAM;
  const gram = Math.floor((spent / rate) * 1e6) / 1e6;
  if (spent <= 0 || gram <= 0) return state;
  return source === "NCTR"
    ? { ...state, coins: round(state.coins - spent), gram: round((state.gram ?? 0) + gram) }
    : { ...state, honey: round(state.honey - spent), gram: round((state.gram ?? 0) + gram) };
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

/**
 * Grant the flat $20 welcome gift once: 200 NCTR (= 20 HONEY at the fixed
 * 10:1 rate). Returns the state unchanged when already claimed, so it can
 * never be granted twice — even across concurrent loads.
 */
export const grantWelcomeGift = (state: HiveState): HiveState => {
  if (state.welcomeClaimed) return state;
  const credited = claimWelcome(state, WELCOME_GIFT_NCTR);
  if (credited === state) return state;
  return { ...credited, welcomeUsd: WELCOME_GIFT_USD };
};

export const completeMission = (state: HiveState, missionId: string, coins: number): HiveState => {
  if (state.completedMissions.includes(missionId) || coins <= 0) return state;
  return {
    ...state,
    coins: round(state.coins + coins),
    completedMissions: [...state.completedMissions, missionId],
  };
};

/**
 * Adsgram-confirmed ad views.
 *
 * Flow: the Adsgram Reward URL calls the server after a user watches a
 * rewarded ad to the end (recordAdConfirmation). The client then claims
 * the confirmed view (claimAdView), which is what increments adsWatched.
 * Nothing here trusts the client: a view only counts after the provider
 * confirmed it server-side, and each confirmed view is consumed once.
 */

/** Record one provider-confirmed ad view, waiting to be claimed. */
export const recordAdConfirmation = (state: HiveState): HiveState => ({
  ...state,
  adsPending: (state.adsPending ?? 0) + 1,
});

/** Consume one confirmed ad view into adsWatched. Unchanged when none is pending. */
export const claimAdView = (state: HiveState): HiveState => {
  if ((state.adsPending ?? 0) <= 0) return state;
  return { ...state, adsPending: state.adsPending - 1, adsWatched: state.adsWatched + 1 };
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
  balance: number; // Selected currency amount, NCTR, HONEY or GRAM
  asset?: typeof COIN_SYMBOL | "HONEY" | "GRAM";
  feePaid: boolean;
  referrals: number; // Qualified referrals only: an invited friend counts once their account is verified.
  purchasedBee?: boolean;
  adsWatched?: number;
}): WithdrawalCheck => {
  const adsOk = (input.adsWatched ?? 0) >= WITHDRAWAL_ADS;
  // HONEY and GRAM need just a positive balance; NCTR keeps its 150 minimum.
  const balanceOk = Number.isFinite(input.balance) && (input.asset === "HONEY" || input.asset === "GRAM" ? input.balance > 0 : input.balance >= MIN_WITHDRAWAL);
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

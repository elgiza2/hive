import { describe, expect, it } from "vitest";
import {
  checkWithdrawal,
  claimAdView,
  claimSession,
  convertCoinsFixed,
  convertToGram,
  CONVERT_HONEY_PER_GRAM,
  CONVERT_NCTR_PER_GRAM,
  CONVERT_NCTR_PER_HONEY,
  creditJarReward,
  grantDailyPetal,
  grantWelcomeGift,
  initialHiveState,
  JAR_DAILY_CAP,
  nextSessionReward,
  recordAdConfirmation,
  recordJarOpened,
  spendPetals,
  startSession,
  WELCOME_GIFT_HONEY,
  WELCOME_GIFT_NCTR,
  WELCOME_GIFT_USD,
} from "./economy";

describe("foraging sessions", () => {
  it("starts a session and claims the free reward after 2h", () => {
    const now = Date.now();
    const started = startSession(initialHiveState(now), now);
    expect(started.sessionStartedAt).toBe(now);
    // Not ready yet
    expect(claimSession(started, now + 60_000)).toBe(started);
    const claimed = claimSession(started, now + 2 * 60 * 60 * 1000);
    expect(claimed.coins).toBe(0.5);
    expect(claimed.sessionStartedAt).toBeNull();
    expect(claimed.foragedToday).toBe(0.5);
  });

  it("caps free foraging at the daily cap", () => {
    const now = Date.now();
    const state = { ...initialHiveState(now), foragedToday: 2.5 };
    expect(nextSessionReward(state, now)).toBe(0);
    expect(startSession(state, now)).toBe(state);
  });
});

describe("daily petals", () => {
  it("grants one petal per new day and resets jar counters", () => {
    const day1 = new Date("2026-12-07T10:00:00Z").getTime();
    const day2 = new Date("2026-12-08T10:00:00Z").getTime();
    const fresh = initialHiveState(day1);
    const s1 = grantDailyPetal(fresh, day1);
    expect(s1).toBe(fresh); // same day — no grant, same object back
    const withJars = { ...initialHiveState(day1), petals: 2, jarsEarnedToday: 15, jarsOpenedToday: 3 };
    const s2 = grantDailyPetal(withJars, day2);
    expect(s2.petals).toBe(3);
    expect(s2.jarsEarnedToday).toBe(0);
    expect(s2.jarsOpenedToday).toBe(0);
  });

  it("spending petals is blocked when there are not enough", () => {
    const s = { ...initialHiveState(), petals: 2 };
    expect(spendPetals(s, 3)).toBe(s);
    expect(spendPetals(s, 2).petals).toBe(0);
  });
});

describe("jar daily cap", () => {
  it("credits up to the 20 NCTR daily cap and no more", () => {
    const now = Date.now();
    const s = { ...initialHiveState(now), jarsEarnedToday: 18 };
    const credited = creditJarReward(s, 10, now);
    expect(credited.coins).toBe(2);
    expect(credited.jarsEarnedToday).toBe(20);
    expect(creditJarReward(credited, 5, now)).toBe(credited);
    expect(JAR_DAILY_CAP).toBe(20);
  });

  it("counts opened jars and resets on a new day", () => {
    const day1 = new Date("2026-12-07T10:00:00Z").getTime();
    const day2 = new Date("2026-12-08T10:00:00Z").getTime();
    const s1 = recordJarOpened(initialHiveState(day1), day1);
    expect(s1.jarsOpenedToday).toBe(1);
    const s2 = recordJarOpened(s1, day2);
    expect(s2.jarsOpenedToday).toBe(1); // new day resets the counter
  });
});

describe("fixed NCTR → HONEY conversion", () => {
  it("converts at 10 NCTR = 1 HONEY", () => {
    expect(CONVERT_NCTR_PER_HONEY).toBe(10);
    const s = { ...initialHiveState(), coins: 100 };
    const converted = convertCoinsFixed(s, 50);
    expect(converted.coins).toBe(50);
    expect(converted.honey).toBe(5);
    expect(convertCoinsFixed(s, 25).honey).toBe(2.5);
    expect(convertCoinsFixed(s, 1).honey).toBe(0.1);
  });

  it("caps at the balance and rejects empty conversions", () => {
    const s = { ...initialHiveState(), coins: 30 };
    const capped = convertCoinsFixed(s, 100);
    expect(capped.coins).toBe(0);
    expect(capped.honey).toBe(3);
    expect(convertCoinsFixed(s, 0)).toBe(s);
    expect(convertCoinsFixed(s, -5)).toBe(s);
    const empty = { ...initialHiveState(), coins: 0 };
    expect(convertCoinsFixed(empty, 10)).toBe(empty);
  });
});

describe("flat $20 welcome gift", () => {
  it("grants exactly 200 NCTR (= 20 HONEY) once, never twice", () => {
    expect(WELCOME_GIFT_USD).toBe(20);
    expect(WELCOME_GIFT_NCTR).toBe(200);
    expect(WELCOME_GIFT_HONEY).toBe(20);
    expect(WELCOME_GIFT_NCTR / CONVERT_NCTR_PER_HONEY).toBe(WELCOME_GIFT_HONEY);
    const fresh = initialHiveState();
    expect(fresh.welcomeClaimed).toBe(false);
    const gifted = grantWelcomeGift(fresh);
    expect(gifted.coins).toBe(200);
    expect(gifted.welcomeClaimed).toBe(true);
    expect(gifted.welcomeUsd).toBe(20);
    // Grant-once: a second call is a no-op, same object back.
    expect(grantWelcomeGift(gifted)).toBe(gifted);
    expect(grantWelcomeGift(gifted).coins).toBe(200);
  });

  it("leaves an already-claimed state untouched", () => {
    const claimed = { ...initialHiveState(), welcomeClaimed: true, coins: 500, welcomeUsd: 20 };
    expect(grantWelcomeGift(claimed)).toBe(claimed);
  });
});

describe("Adsgram-confirmed ad views", () => {
  it("records a confirmed view, then consumes it exactly once into adsWatched", () => {
    const fresh = initialHiveState();
    expect(fresh.adsPending).toBe(0);
    expect(claimAdView(fresh)).toBe(fresh); // nothing pending — no-op
    const confirmed = recordAdConfirmation(fresh);
    expect(confirmed.adsPending).toBe(1);
    expect(confirmed.adsWatched).toBe(0);
    const claimed = claimAdView(confirmed);
    expect(claimed.adsPending).toBe(0);
    expect(claimed.adsWatched).toBe(1);
    // Consumed — a second claim is a no-op.
    expect(claimAdView(claimed)).toBe(claimed);
  });

  it("counts two confirmed views toward the withdrawal requirement", () => {
    let s = initialHiveState();
    s = recordAdConfirmation(recordAdConfirmation(s));
    s = claimAdView(claimAdView(s));
    expect(s.adsWatched).toBe(2);
    expect(s.adsPending).toBe(0);
    expect(checkWithdrawal({ balance: 200, feePaid: true, referrals: 0, purchasedBee: true, adsWatched: s.adsWatched }).nextStep).toBe("ready");
  });
});

describe("fixed conversion into GRAM", () => {
  it("converts NCTR → GRAM at 10 NCTR = 1 GRAM", () => {
    expect(CONVERT_NCTR_PER_GRAM).toBe(10);
    const s = { ...initialHiveState(), coins: 100 };
    const converted = convertToGram(s, 50, "NCTR");
    expect(converted.coins).toBe(50);
    expect(converted.gram).toBe(5);
    expect(convertToGram(s, 25, "NCTR").gram).toBe(2.5);
    expect(convertToGram(s, 1, "NCTR").gram).toBe(0.1);
    expect(converted.honey).toBe(0); // GRAM conversion never touches HONEY
  });

  it("converts HONEY → GRAM at 1 HONEY = 1 GRAM", () => {
    expect(CONVERT_HONEY_PER_GRAM).toBe(1);
    const s = { ...initialHiveState(), coins: 100, honey: 20 };
    const converted = convertToGram(s, 5, "HONEY");
    expect(converted.honey).toBe(15);
    expect(converted.gram).toBe(5);
    expect(converted.coins).toBe(100); // HONEY conversion never touches NCTR
  });

  it("caps at the source balance and rejects empty conversions", () => {
    const s = { ...initialHiveState(), coins: 30, honey: 4 };
    const capped = convertToGram(s, 100, "NCTR");
    expect(capped.coins).toBe(0);
    expect(capped.gram).toBe(3);
    const cappedHoney = convertToGram(s, 100, "HONEY");
    expect(cappedHoney.honey).toBe(0);
    expect(cappedHoney.gram).toBe(4);
    expect(convertToGram(s, 0, "NCTR")).toBe(s);
    expect(convertToGram(s, -5, "HONEY")).toBe(s);
    const empty = initialHiveState();
    expect(empty.gram).toBe(0);
    expect(convertToGram(empty, 10, "NCTR")).toBe(empty);
    expect(convertToGram(empty, 10, "HONEY")).toBe(empty);
  });

  it("treats GRAM like HONEY for withdrawal: any positive balance is enough", () => {
    const base = { feePaid: true, referrals: 0, purchasedBee: true, adsWatched: 2 };
    expect(checkWithdrawal({ ...base, asset: "GRAM", balance: 5 }).nextStep).toBe("ready");
    expect(checkWithdrawal({ ...base, asset: "GRAM", balance: 5 }).allowed).toBe(true);
    expect(checkWithdrawal({ ...base, asset: "GRAM", balance: 0 }).nextStep).toBe("balance");
    expect(checkWithdrawal({ ...base, asset: "GRAM", balance: 0 }).allowed).toBe(false);
    // NCTR still keeps its 150 minimum.
    expect(checkWithdrawal({ ...base, asset: "NCTR", balance: 100 }).nextStep).toBe("balance");
    expect(checkWithdrawal({ ...base, asset: "NCTR", balance: 150 }).nextStep).toBe("ready");
  });
});

describe("withdrawal checklist", () => {
  it("walks fee → bee → ads → balance → ready", () => {
    const base = { balance: 200, feePaid: false, referrals: 0, purchasedBee: false, adsWatched: 0 };
    expect(checkWithdrawal(base).nextStep).toBe("fee");
    expect(checkWithdrawal({ ...base, feePaid: true }).nextStep).toBe("bee");
    expect(checkWithdrawal({ ...base, feePaid: true, purchasedBee: true }).nextStep).toBe("ads");
    expect(checkWithdrawal({ ...base, feePaid: true, purchasedBee: true, adsWatched: 2, balance: 10 }).nextStep).toBe("balance");
    const ready = checkWithdrawal({ ...base, feePaid: true, purchasedBee: true, adsWatched: 2 });
    expect(ready.nextStep).toBe("ready");
    expect(ready.allowed).toBe(true);
  });
});

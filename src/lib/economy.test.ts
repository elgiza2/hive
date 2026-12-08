import { describe, expect, it } from "vitest";
import {
  checkWithdrawal,
  claimSession,
  convertCoinsFixed,
  CONVERT_NCTR_PER_HONEY,
  creditJarReward,
  grantDailyPetal,
  initialHiveState,
  JAR_DAILY_CAP,
  nextSessionReward,
  recordJarOpened,
  spendPetals,
  startSession,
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

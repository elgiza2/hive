import { describe, expect, it } from "vitest";
import { JAR_ODDS, JAR_TIERS, jarCost, jarTierInfo, rollJar } from "./honeyjar";

describe("jar costs", () => {
  it("charges 1 / 3 / 5 petals", () => {
    expect(jarCost("clover")).toBe(1);
    expect(jarCost("wildflower")).toBe(3);
    expect(jarCost("royal")).toBe(5);
  });
});

describe("jar odds", () => {
  it("sums to 100 with the 55/30/12/3 shape", () => {
    expect(JAR_ODDS).toEqual([
      { rarity: "Common", chance: 55 },
      { rarity: "Rare", chance: 30 },
      { rarity: "Epic", chance: 12 },
      { rarity: "Legendary", chance: 3 },
    ]);
    expect(JAR_ODDS.reduce((t, o) => t + o.chance, 0)).toBe(100);
  });

  it("rolls Common at the bottom of the band", () => {
    const roll = rollJar("clover", 0);
    expect(roll.rarity).toBe("Common");
    expect(roll.amount).toBe(1);
  });

  it("rolls Rare just past 0.55 and Legendary just past 0.97", () => {
    expect(rollJar("clover", 0.55).rarity).toBe("Rare");
    expect(rollJar("clover", 0.85).rarity).toBe("Epic");
    expect(rollJar("clover", 0.97).rarity).toBe("Legendary");
    expect(rollJar("clover", 0.999).rarity).toBe("Legendary");
  });

  it("stays inside each tier's range per rarity", () => {
    for (const tier of JAR_TIERS) {
      for (const [rarity, [min, max]] of Object.entries(tier.ranges)) {
        const probes =
          rarity === "Common" ? [0, 0.27, 0.549] : rarity === "Rare" ? [0.55, 0.7, 0.849] : rarity === "Epic" ? [0.85, 0.91, 0.969] : [0.97, 0.985, 0.999];
        for (const p of probes) {
          const roll = rollJar(tier.tier, p);
          expect(roll.rarity).toBe(rarity);
          expect(roll.amount).toBeGreaterThanOrEqual(min);
          expect(roll.amount).toBeLessThanOrEqual(max);
        }
      }
    }
  });

  it("royal Legendary tops out at 200", () => {
    expect(rollJar("royal", 0.9999).amount).toBe(200);
    expect(jarTierInfo("royal").ranges.Legendary).toEqual([91, 200]);
  });

  it("rejects out-of-range randoms", () => {
    expect(() => rollJar("clover", -0.1)).toThrow("Invalid random value");
    expect(() => rollJar("clover", 1)).toThrow("Invalid random value");
    expect(() => rollJar("clover", Number.NaN)).toThrow("Invalid random value");
  });
});

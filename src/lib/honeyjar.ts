/**
 * Honey jars. Petals open jars; jars pay NCTR. All amounts are NCTR and
 * capped per day by JAR_DAILY_CAP (see economy.ts). The roll and the credit
 * happen only on the server (src/server/honeyjar.server.ts) — never trust a
 * client roll. Mirrors STONE's luckbox.ts with a bee-world skin.
 */

export type JarTier = "clover" | "wildflower" | "royal";
export type JarRarity = "Common" | "Rare" | "Epic" | "Legendary";

export interface JarRoll {
  tier: JarTier;
  rarity: JarRarity;
  amount: number; // NCTR
}

export interface JarTierInfo {
  tier: JarTier;
  name: string;
  cost: number; // petals
  tagline: string;
  /** [min, max] NCTR per rarity, in Common / Rare / Epic / Legendary order. */
  ranges: Record<JarRarity, readonly [number, number]>;
}

/** Petal cost per jar tier. */
export const JAR_COSTS: Record<JarTier, number> = { clover: 1, wildflower: 3, royal: 5 };

export const jarCost = (tier: JarTier): number => JAR_COSTS[tier];

export const JAR_TIERS: JarTierInfo[] = [
  {
    tier: "clover",
    name: "Clover Jar",
    cost: 1,
    tagline: "A quick dip for a small taste.",
    ranges: { Common: [1, 3], Rare: [4, 8], Epic: [9, 15], Legendary: [16, 30] },
  },
  {
    tier: "wildflower",
    name: "Wildflower Jar",
    cost: 3,
    tagline: "Three petals, a much sweeter prize.",
    ranges: { Common: [3, 8], Rare: [9, 18], Epic: [19, 35], Legendary: [36, 70] },
  },
  {
    tier: "royal",
    name: "Royal Jelly Jar",
    cost: 5,
    tagline: "The queen's reserve. Up to 200 NCTR inside.",
    ranges: { Common: [8, 20], Rare: [21, 45], Epic: [46, 90], Legendary: [91, 200] },
  },
];

export const jarTierInfo = (tier: JarTier): JarTierInfo => JAR_TIERS.find((t) => t.tier === tier) ?? JAR_TIERS[0]!;

/** Rarity odds. Common 55% / Rare 30% / Epic 12% / Legendary 3%. */
export const JAR_ODDS: { rarity: JarRarity; chance: number }[] = [
  { rarity: "Common", chance: 55 },
  { rarity: "Rare", chance: 30 },
  { rarity: "Epic", chance: 12 },
  { rarity: "Legendary", chance: 3 },
];

/**
 * Roll one jar from a single uniform random in [0, 1).
 * The rarity band is picked first; the amount is then spread evenly across
 * that rarity's range using the position inside the band, so the roll is
 * fully deterministic from one input (and easy to test at the boundaries).
 */
export const rollJar = (tier: JarTier, random01: number): JarRoll => {
  if (!Number.isFinite(random01) || random01 < 0 || random01 >= 1) {
    throw new Error("Invalid random value");
  }
  const info = jarTierInfo(tier);
  const rarity: JarRarity =
    random01 < 0.55 ? "Common" : random01 < 0.85 ? "Rare" : random01 < 0.97 ? "Epic" : "Legendary";
  const bandStart = rarity === "Common" ? 0 : rarity === "Rare" ? 0.55 : rarity === "Epic" ? 0.85 : 0.97;
  const bandWidth = rarity === "Common" ? 0.55 : rarity === "Rare" ? 0.3 : rarity === "Epic" ? 0.12 : 0.03;
  const [min, max] = info.ranges[rarity];
  const position = (random01 - bandStart) / bandWidth;
  const amount = min + Math.floor(position * (max - min + 1));
  return { tier, rarity, amount };
};

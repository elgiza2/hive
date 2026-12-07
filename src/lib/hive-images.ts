/** Bundled art — every image is a local .webp in src/assets/. No __l5e pointers, no hotlinks. */
import heroBee from "@/assets/bees/hero-bee.webp";
import queenBee from "@/assets/bees/queen-bee.webp";
import workerBee from "@/assets/bees/worker-bee.webp";
import scoutBee from "@/assets/bees/scout-bee.webp";
import jarClover from "@/assets/jars/jar-clover.webp";
import jarWildflower from "@/assets/jars/jar-wildflower.webp";
import jarRoyal from "@/assets/jars/jar-royal.webp";
import nectarCoin from "@/assets/nectar-coin.webp";

export const HIVE_IMAGES = {
  heroBee,
  queenBee,
  workerBee,
  scoutBee,
  jarClover,
  jarWildflower,
  jarRoyal,
  nectarCoin,
} as const;

export const JAR_IMAGES = {
  clover: jarClover,
  wildflower: jarWildflower,
  royal: jarRoyal,
} as const;

export const BEE_IMAGES = [scoutBee, workerBee, heroBee, queenBee] as const;

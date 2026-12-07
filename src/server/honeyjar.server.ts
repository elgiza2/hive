/**
 * Server-only honey-jar logic. Rolls happen here with crypto randomness;
 * the client never credits NCTR. Mirrors STONE's luckbox.server.ts.
 */
import { supabaseAdmin, telegramIdentity, readPlayer, saveWithRetry } from "./identity.server.js";
import {
  JAR_DAILY_CAP,
  creditJarReward,
  dayKey,
  grantDailyPetal,
  recordJarOpened,
  spendPetals,
} from "../lib/economy.js";
import { jarCost, rollJar, type JarRoll, type JarTier } from "../lib/honeyjar.js";

export async function claimDailyPetalServer(initData: string) {
  const user = await telegramIdentity(initData);
  const now = Date.now();
  return saveWithRetry(user.id, (state) => grantDailyPetal(state, now));
}

export interface OpenJarResult {
  state: ReturnType<typeof grantDailyPetal>;
  rarity: JarRoll["rarity"];
  amount: number;
  jar: JarTier;
  petalsLeft: number;
  earnedToday: number;
}

export async function openHoneyJarServer(initData: string, jar: JarTier): Promise<OpenJarResult> {
  const user = await telegramIdentity(initData);
  const now = Date.now();
  const cost = jarCost(jar);
  const random01 = (crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) / 4294967296;
  const roll = rollJar(jar, random01);
  for (let attempt = 0; attempt < 4; attempt++) {
    const { state, version } = await readPlayer(user.id);
    if (state.petals < cost) throw new Error("Not enough petals. Claim your daily petal or buy a petal pack.");
    const earnedToday = state.jarsDay === dayKey(now) ? state.jarsEarnedToday : 0;
    if (earnedToday >= JAR_DAILY_CAP) throw new Error("Daily honey jar rewards reached. Come back tomorrow.");
    const next = recordJarOpened(creditJarReward(spendPetals(state, cost), roll.amount, now), now);
    const { data: saved, error } = await supabaseAdmin().rpc("hive_save_state", {
      p_id: user.id,
      p_version: version,
      p_state: JSON.parse(JSON.stringify(next)),
    });
    if (error) throw new Error("Could not save your balance.");
    if (saved) {
      return {
        state: next,
        rarity: roll.rarity,
        amount: Math.min(roll.amount, JAR_DAILY_CAP - earnedToday),
        jar,
        petalsLeft: next.petals,
        earnedToday: next.jarsEarnedToday,
      };
    }
  }
  throw new Error("Balance changed. Please try again.");
}

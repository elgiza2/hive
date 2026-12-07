import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  claimSession,
  completeMission,
  creditJarReward,
  grantDailyPetal,
  initialHiveState,
  JAR_DAILY_CAP,
  recordJarOpened,
  spendPetals,
  startSession,
  type HiveState,
} from "@/lib/economy";
import { rollJar, type JarTier } from "@/lib/honeyjar";

/**
 * Local/demo state. The server is the source of truth once Supabase exists;
 * until then the app keeps a local hive in localStorage so the whole flow
 * (forage → petals → jars → shop → wallet) is fully playable offline.
 * Mirrors STONE's query-cache pattern: paint instantly from local state,
 * refresh from the server when it is configured.
 */
const STORAGE_KEY = "hive-state-v1";

function loadState(): HiveState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialHiveState();
    return { ...initialHiveState(), ...(JSON.parse(raw) as Partial<HiveState>) };
  } catch {
    return initialHiveState();
  }
}

export interface JarOpenResult {
  rarity: string;
  amount: number;
  jar: JarTier;
  petalsLeft: number;
  earnedToday: number;
}

interface HiveContextValue {
  state: HiveState;
  startForaging: () => void;
  claimForage: () => void;
  claimDailyPetal: () => void;
  openJar: (tier: JarTier) => JarOpenResult | null;
  completeMission: (missionId: string, reward: number) => void;
  addPetals: (n: number, orderId: string) => void;
  addCoins: (n: number) => void;
  setFeePaid: () => void;
  addReferral: () => void;
}

const HiveContext = createContext<HiveContextValue | null>(null);

export function HiveProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<HiveState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full / private mode */
    }
  }, [state]);

  // Live tick so the foraging ring and countdowns update.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const startForaging = useCallback(() => setState((s) => startSession(s)), []);
  const claimForage = useCallback(() => setState((s) => claimSession(s)), []);
  const claimDailyPetal = useCallback(() => setState((s) => grantDailyPetal(s)), []);
  const completeMissionCb = useCallback(
    (missionId: string, reward: number) => setState((s) => completeMission(s, missionId, reward)),
    [],
  );
  const addPetals = useCallback(
    (n: number, orderId: string) =>
      setState((s) =>
        s.shopPetalsGranted.includes(orderId)
          ? s
          : { ...s, petals: s.petals + n, shopPetalsGranted: [...s.shopPetalsGranted, orderId] },
      ),
    [],
  );
  const addCoins = useCallback((n: number) => setState((s) => ({ ...s, coins: s.coins + n })), []);
  const setFeePaid = useCallback(() => setState((s) => ({ ...s, feePaid: true })), []);
  const addReferral = useCallback(() => setState((s) => ({ ...s, referrals: s.referrals + 1 })), []);

  const openJar = useCallback(
    (tier: JarTier): JarOpenResult | null => {
      const cost = tier === "clover" ? 1 : tier === "wildflower" ? 3 : 5;
      if (state.petals < cost) return null;
      // Local roll for demo mode; the server roll (src/server/honeyjar.server.ts)
      // replaces this once Supabase exists.
      const roll = rollJar(tier, Math.random());
      const sameDay = state.jarsDay === new Date().toISOString().slice(0, 10);
      const capped = Math.min(roll.amount, JAR_DAILY_CAP - (sameDay ? state.jarsEarnedToday : 0));
      if (capped <= 0) return null;
      const next = recordJarOpened(creditJarReward(spendPetals(state, cost), roll.amount), Date.now());
      setState(next);
      return { rarity: roll.rarity, amount: capped, jar: tier, petalsLeft: next.petals, earnedToday: next.jarsEarnedToday };
    },
    [state],
  );

  const value = useMemo<HiveContextValue>(
    () => ({
      state,
      startForaging,
      claimForage,
      claimDailyPetal,
      openJar,
      completeMission: completeMissionCb,
      addPetals,
      addCoins,
      setFeePaid,
      addReferral,
    }),
    [state, startForaging, claimForage, claimDailyPetal, openJar, completeMissionCb, addPetals, addCoins, setFeePaid, addReferral],
  );

  return <HiveContext.Provider value={value}>{children}</HiveContext.Provider>;
}

export function useHive(): HiveContextValue {
  const ctx = useContext(HiveContext);
  if (!ctx) throw new Error("useHive must be used inside <HiveProvider>");
  return ctx;
}

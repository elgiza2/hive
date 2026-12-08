import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  claimSession,
  completeMission,
  convertCoinsFixed,
  convertToGram,
  creditJarReward,
  grantDailyPetal,
  grantWelcomeGift,
  initialHiveState,
  JAR_DAILY_CAP,
  recordJarOpened,
  spendPetals,
  startSession,
  type HiveState,
} from "@/lib/economy";
import { showRewardedAd } from "@/lib/adsgram";
import { rollJar, type JarTier } from "@/lib/honeyjar";
import { getInitData, getStartParam } from "@/lib/telegram";
import {
  apiClaimForage,
  apiClaimPetal,
  apiCompleteMission,
  apiConvert,
  apiCreateOrder,
  apiLoadState,
  apiOpenJar,
  apiStartForage,
  apiVerifyPayment,
  apiWatchAd,
  apiWithdrawRequest,
  fetchConfig,
  HiveApiError,
  type HiveConfig,
  type JarOpenResponse,
  type OrderQuote,
} from "@/lib/api";

/**
 * HIVE state, two modes:
 * - server mode (Telegram initData present): the server owns all balances.
 *   Every mutation goes through the API; a failed call changes nothing
 *   locally and surfaces its error. No silent demo fallback for real users.
 * - demo mode (no initData — local dev / plain browser): the previous
 *   localStorage flow, clearly labeled in the UI. Demo balances are not
 *   real and never sync to the server.
 */
const STORAGE_KEY = "hive-state-v1";

function loadLocalState(): HiveState {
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

type Mode = "server" | "demo";

interface HiveContextValue {
  state: HiveState;
  mode: Mode;
  loading: boolean;
  busy: boolean;
  error: string | null;
  config: HiveConfig | null;
  refresh: () => Promise<void>;
  dismissError: () => void;
  startForaging: () => Promise<void>;
  claimForage: () => Promise<void>;
  claimDailyPetal: () => Promise<void>;
  openJar: (tier: JarTier) => Promise<JarOpenResult | null>;
  completeMission: (missionId: string, reward: number) => Promise<void>;
  convert: (amount: number) => Promise<void>;
  convertToGram: (amount: number, source: "NCTR" | "HONEY") => Promise<void>;
  createOrder: (kind: string) => Promise<OrderQuote>;
  verifyPayment: (kind: string, orderId: string) => Promise<void>;
  requestWithdrawal: (asset: "NCTR" | "HONEY" | "GRAM", amount: number, address: string) => Promise<void>;
  watchAd: () => Promise<void>;
}

const HiveContext = createContext<HiveContextValue | null>(null);

export function HiveProvider({ children }: { children: ReactNode }) {
  const initDataRef = useRef<string>("");
  const [mode, setMode] = useState<Mode>("demo");
  const [state, setState] = useState<HiveState>(() => initialHiveState());
  const [config, setConfig] = useState<HiveConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // First paint: decide the mode, load the server state or the demo hive.
  // The config fetch and the state fetch run in PARALLEL (not sequentially):
  // on a cold Vercel function each can take seconds, and the shell must not
  // wait for both round trips before it can show the hive.
  useEffect(() => {
    let cancelled = false;
    const boot = async () => {
      const initData = getInitData();
      initDataRef.current = initData;
      const configPromise = fetchConfig().catch(() => null);
      if (!initData) {
        // Demo hive is local-only: apply the same flat $20 gift as the server.
        const cfg = await configPromise;
        if (!cancelled) {
          if (cfg) setConfig(cfg);
          setState(grantWelcomeGift(loadLocalState()));
          setMode("demo");
          setLoading(false);
        }
        return;
      }
      setMode("server");
      const [cfg, stateResult] = await Promise.all([
        configPromise,
        apiLoadState(initData, getStartParam()).then(
          (r) => ({ ok: true as const, state: r.state }),
          (err: unknown) => ({ ok: false as const, error: err }),
        ),
      ]);
      if (cancelled) return;
      if (cfg) setConfig(cfg);
      if (stateResult.ok) {
        setState(stateResult.state);
      } else {
        const err = stateResult.error;
        setError(err instanceof Error ? err.message : "Could not load your hive.");
      }
      setLoading(false);
    };
    void boot();
    return () => {
      cancelled = true;
    };
  }, []);

  // Demo mode persistence only.
  useEffect(() => {
    if (mode !== "demo" || loading) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage full / private mode */
    }
  }, [state, mode, loading]);

  // Live tick so the foraging ring and countdowns update.
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const dismissError = useCallback(() => setError(null), []);

  const refresh = useCallback(async () => {
    const initData = initDataRef.current;
    if (!initData) return;
    setLoading(true);
    try {
      const { state: serverState } = await apiLoadState(initData, getStartParam());
      setState(serverState);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load your hive.");
    } finally {
      setLoading(false);
    }
  }, []);

  /** Run a server mutation: busy flag on, state replaced only on success, error surfaced on failure. */
  const mutate = useCallback(
    async (fn: (initData: string) => Promise<{ state: HiveState }>): Promise<HiveState | null> => {
      const initData = initDataRef.current;
      if (!initData) throw new HiveApiError("Open HIVE inside Telegram to use your real hive.");
      setBusy(true);
      setError(null);
      try {
        const { state: next } = await fn(initData);
        setState(next);
        return next;
      } catch (err) {
        setError(err instanceof Error ? err.message : "The HIVE server returned an error.");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  const startForaging = useCallback(async () => {
    if (mode === "demo") {
      setState((s) => startSession(s));
      return;
    }
    await mutate((initData) => apiStartForage(initData));
  }, [mode, mutate]);

  const claimForage = useCallback(async () => {
    if (mode === "demo") {
      setState((s) => claimSession(s));
      return;
    }
    await mutate((initData) => apiClaimForage(initData));
  }, [mode, mutate]);

  const claimDailyPetal = useCallback(async () => {
    if (mode === "demo") {
      setState((s) => grantDailyPetal(s));
      return;
    }
    await mutate((initData) => apiClaimPetal(initData));
  }, [mode, mutate]);

  const openJar = useCallback(
    async (tier: JarTier): Promise<JarOpenResult | null> => {
      if (mode === "demo") {
        // Local roll for demo mode only; the server roll replaces this for real users.
        const cost = tier === "clover" ? 1 : tier === "wildflower" ? 3 : 5;
        let result: JarOpenResult | null = null;
        setState((prev) => {
          if (prev.petals < cost) return prev;
          const roll = rollJar(tier, Math.random());
          const sameDay = prev.jarsDay === new Date().toISOString().slice(0, 10);
          const capped = Math.min(roll.amount, JAR_DAILY_CAP - (sameDay ? prev.jarsEarnedToday : 0));
          if (capped <= 0) return prev;
          const next = recordJarOpened(creditJarReward(spendPetals(prev, cost), roll.amount), Date.now());
          result = { rarity: roll.rarity, amount: capped, jar: tier, petalsLeft: next.petals, earnedToday: next.jarsEarnedToday };
          return next;
        });
        return result;
      }
      const initData = initDataRef.current;
      if (!initData) return null;
      setBusy(true);
      setError(null);
      try {
        const res: JarOpenResponse = await apiOpenJar(initData, tier);
        setState(res.state);
        return { rarity: res.rarity, amount: res.amount, jar: res.jar, petalsLeft: res.petalsLeft, earnedToday: res.earnedToday };
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not open the jar.");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [mode],
  );

  const completeMissionCb = useCallback(
    async (missionId: string, _reward: number) => {
      if (mode === "demo") {
        setState((s) => completeMission(s, missionId, _reward));
        return;
      }
      await mutate((initData) => apiCompleteMission(initData, missionId));
    },
    [mode, mutate],
  );

  const convert = useCallback(
    async (amount: number) => {
      if (mode === "demo") {
        // Demo hive is local-only: apply the same fixed 10:1 rate as the server.
        setState((s) => convertCoinsFixed(s, amount));
        return;
      }
      await mutate((initData) => apiConvert(initData, amount));
    },
    [mode, mutate],
  );

  const convertToGramCb = useCallback(
    async (amount: number, source: "NCTR" | "HONEY") => {
      if (mode === "demo") {
        // Demo hive is local-only: apply the same fixed GRAM rates as the server.
        setState((s) => convertToGram(s, amount, source));
        return;
      }
      await mutate((initData) => apiConvert(initData, amount, "GRAM", source));
    },
    [mode, mutate],
  );

  const createOrder = useCallback(async (kind: string): Promise<OrderQuote> => {
    const initData = initDataRef.current;
    if (!initData) throw new HiveApiError("Open HIVE inside Telegram to pay for real.");
    setBusy(true);
    setError(null);
    try {
      return await apiCreateOrder(initData, kind);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not create the order.";
      setError(message);
      throw err instanceof Error ? err : new Error(message);
    } finally {
      setBusy(false);
    }
  }, []);

  const verifyPayment = useCallback(
    async (kind: string, orderId: string) => {
      await mutate((initData) => apiVerifyPayment(initData, kind, orderId));
    },
    [mutate],
  );

  const requestWithdrawal = useCallback(
    async (asset: "NCTR" | "HONEY" | "GRAM", amount: number, address: string) => {
      if (mode === "demo") {
        setError("Withdrawals need your real hive — open HIVE inside Telegram.");
        return;
      }
      await mutate((initData) => apiWithdrawRequest(initData, asset, amount, address));
    },
    [mode, mutate],
  );

  /**
   * Watch a rewarded ad. The Adsgram SDK resolves only after a full view;
   * the server then consumes one provider-confirmed view into adsWatched.
   * The provider callback can lag the client by a few seconds, so a
   * "not confirmed yet" claim is retried once after 6s. Nothing is ever
   * credited from the client alone.
   */
  const watchAd = useCallback(async () => {
    if (mode === "demo") {
      setError("Watching ads needs your real hive — open HIVE inside Telegram.");
      return;
    }
    const blockId = config?.adsgramBlockId;
    if (!blockId) {
      setError("Ads are being connected — the ad network account is being set up. Check back soon.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await showRewardedAd(blockId);
      try {
        const { state: next } = await apiWatchAd(initDataRef.current);
        setState(next);
      } catch {
        await new Promise((r) => setTimeout(r, 6000));
        const { state: next } = await apiWatchAd(initDataRef.current);
        setState(next);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not watch the ad.");
    } finally {
      setBusy(false);
    }
  }, [mode, config]);

  const value = useMemo<HiveContextValue>(
    () => ({
      state,
      mode,
      loading,
      busy,
      error,
      config,
      refresh,
      dismissError,
      startForaging,
      claimForage,
      claimDailyPetal,
      openJar,
      completeMission: completeMissionCb,
      convert,
      convertToGram: convertToGramCb,
      createOrder,
      verifyPayment,
      requestWithdrawal,
      watchAd,
    }),
    [
      state, mode, loading, busy, error, config, refresh, dismissError,
      startForaging, claimForage, claimDailyPetal, openJar, completeMissionCb,
      convert, convertToGramCb, createOrder, verifyPayment, requestWithdrawal, watchAd,
    ],
  );

  return <HiveContext.Provider value={value}>{children}</HiveContext.Provider>;
}

export function useHive(): HiveContextValue {
  const ctx = useContext(HiveContext);
  if (!ctx) throw new Error("useHive must be used inside <HiveProvider>");
  return ctx;
}

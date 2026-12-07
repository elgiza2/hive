/** Minimal Telegram Mini App helpers (the SDK script is loaded in index.html). */

export interface TgUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

interface TgWebApp {
  initData?: string;
  initDataUnsafe?: { user?: TgUser; start_param?: string };
  ready?: () => void;
  expand?: () => void;
  requestFullscreen?: () => void;
  disableVerticalSwipes?: () => void;
  setHeaderColor?: (c: string) => void;
  setBackgroundColor?: (c: string) => void;
  isVersionAtLeast?: (v: string) => boolean;
  HapticFeedback?: { impactOccurred?: (s: "light" | "medium" | "heavy") => void };
}

export const getWebApp = (): TgWebApp | null => {
  if (typeof window === "undefined") return null;
  return (window as unknown as { Telegram?: { WebApp?: TgWebApp } }).Telegram?.WebApp ?? null;
};

export const initTelegramFullscreen = () => {
  const app = getWebApp();
  if (!app) return;
  try {
    app.ready?.();
    app.expand?.();
    if (app.isVersionAtLeast?.("8.0")) app.requestFullscreen?.();
    app.disableVerticalSwipes?.();
    app.setHeaderColor?.("#0e0c0a");
    app.setBackgroundColor?.("#0e0c0a");
  } catch {
    /* older clients */
  }
};

export const getTelegramUser = (): TgUser | null => getWebApp()?.initDataUnsafe?.user ?? null;
export const getInitData = (): string => getWebApp()?.initData ?? "";
export const getStartParam = (): string | undefined => getWebApp()?.initDataUnsafe?.start_param;

export const haptic = (style: "light" | "medium" | "heavy" = "light") => {
  try {
    getWebApp()?.HapticFeedback?.impactOccurred?.(style);
  } catch {
    /* ignore */
  }
};

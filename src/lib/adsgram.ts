/**
 * Adsgram rewarded ads for the Telegram Mini App.
 *
 * The Adsgram SDK (sad.min.js) is loaded lazily on first use — only when
 * the user taps "Watch ad". The rewarded flow is:
 *   1. init the controller once with the blockId from the Adsgram
 *      publisher dashboard (Vercel env ADSGRAM_BLOCK_ID, exposed to the
 *      client through /api/hive-config as adsgramBlockId).
 *   2. show() resolves only when the user watched the ad to the end.
 *   3. the client then asks the server to claim the view — the server
 *      credits adsWatched ONLY after Adsgram confirmed the view
 *      server-side through the Reward URL (see src/server/ads.server.ts).
 *      The client promise alone never credits anything.
 *
 * Without a blockId (no Adsgram account yet) every call fails closed
 * with a clear message — ads are never faked.
 */
export const ADSGRAM_SDK_URL = "https://sad.adsgram.ai/js/sad.min.js";

export interface AdsgramShowResult {
  done: boolean;
  description: string;
  state: "load" | "render" | "playing" | "destroy";
  error: boolean;
}

export interface AdsgramController {
  show: () => Promise<AdsgramShowResult>;
}

interface AdsgramGlobal {
  init: (opts: { blockId: string; debug?: boolean }) => AdsgramController;
}

declare global {
  interface Window {
    Adsgram?: AdsgramGlobal;
  }
}

let sdkPromise: Promise<void> | null = null;

/** Load the Adsgram SDK script once. */
export function loadAdsgramSdk(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("Ads are only available inside Telegram."));
  if (window.Adsgram) return Promise.resolve();
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = ADSGRAM_SDK_URL;
    script.async = true;
    script.onload = () => {
      if (window.Adsgram) resolve();
      else reject(new Error("Could not load the ad network. Check your connection and try again."));
    };
    script.onerror = () => reject(new Error("Could not load the ad network. Check your connection and try again."));
    document.head.appendChild(script);
  });
  sdkPromise.catch(() => {
    sdkPromise = null;
  });
  return sdkPromise;
}

let controller: AdsgramController | null = null;
let controllerBlockId: string | null = null;

/**
 * Show one rewarded ad. Resolves only when the user watched it to the
 * end; rejects on skip, close, error, or when ads are not configured.
 */
export async function showRewardedAd(blockId: string): Promise<void> {
  if (!blockId) {
    throw new Error("Ads are being connected — the ad network account is being set up. Check back soon.");
  }
  await loadAdsgramSdk();
  if (!window.Adsgram) {
    throw new Error("Could not load the ad network. Check your connection and try again.");
  }
  if (!controller || controllerBlockId !== blockId) {
    controller = window.Adsgram.init({ blockId });
    controllerBlockId = blockId;
  }
  const result = await controller.show();
  if (!result?.done) {
    throw new Error("Ad was not watched to the end — no reward.");
  }
}

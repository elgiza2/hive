/**
 * TON Connect manifest. Wallets fetch the manifest themselves, so it must
 * be on a publicly reachable host. The manifest URL mirrors the deployed
 * origin on a public host (see tonManifestUrl); the constant below is the
 * production origin.
 */
export const PUBLISHED_APP_ORIGIN = "https://hive-elgizanewio-8265.vercel.app";

export const TON_MANIFEST_URL = `${PUBLISHED_APP_ORIGIN}/tonconnect-manifest.json`;

const isPublicHost = (host: string) => {
  const [hostname = ""] = host.split(":");
  if (hostname === "localhost" || hostname === "127.0.0.1" || hostname === "0.0.0.0" || hostname === "[::1]") {
    return false;
  }
  return !/^(?:id-preview|preview)(?:-[a-z0-9]+)?--/.test(hostname) && !/^project--.+-dev\./.test(hostname);
};

/**
 * The manifest URL a wallet should fetch. On a public host it mirrors that
 * host so the wallet's `url` check matches the dApp origin; on a private
 * preview or dev host it falls back to the published site.
 */
export const tonManifestUrl = () => {
  if (typeof window !== "undefined" && isPublicHost(window.location.host)) {
    return `${window.location.origin}/tonconnect-manifest.json`;
  }
  return TON_MANIFEST_URL;
};

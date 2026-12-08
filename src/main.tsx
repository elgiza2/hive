import "@/lib/buffer-polyfill";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { TonConnectUIProvider } from "@tonconnect/ui-react";
import { HiveProvider } from "@/lib/state";
import { initTelegramFullscreen } from "@/lib/telegram";
import { tonManifestUrl } from "@/lib/tonconnect";
import { router } from "./router.tsx";
import "./styles.css";

initTelegramFullscreen();

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <TonConnectUIProvider manifestUrl={tonManifestUrl()}>
        <HiveProvider>
          <RouterProvider router={router} />
        </HiveProvider>
      </TonConnectUIProvider>
    </QueryClientProvider>
  </StrictMode>,
);

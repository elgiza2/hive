import { createRootRoute, createRoute, createRouter, Outlet } from "@tanstack/react-router";
import { HiveShell } from "@/components/HiveShell";
import { HomePage } from "@/pages/Home";
import { JarsPage } from "@/pages/Jars";
import { ShopPage } from "@/pages/Shop";
import { WalletPage } from "@/pages/Wallet";
import { MissionsPage } from "@/pages/Missions";
import { ProfilePage } from "@/pages/Profile";

const rootRoute = createRootRoute({
  component: () => (
    <HiveShell>
      <Outlet />
    </HiveShell>
  ),
});

const homeRoute = createRoute({ getParentRoute: () => rootRoute, path: "/", component: HomePage });
const jarsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/jars", component: JarsPage });
const shopRoute = createRoute({ getParentRoute: () => rootRoute, path: "/shop", component: ShopPage });
const walletRoute = createRoute({ getParentRoute: () => rootRoute, path: "/wallet", component: WalletPage });
const missionsRoute = createRoute({ getParentRoute: () => rootRoute, path: "/missions", component: MissionsPage });
const profileRoute = createRoute({ getParentRoute: () => rootRoute, path: "/profile", component: ProfilePage });

const routeTree = rootRoute.addChildren([homeRoute, jarsRoute, shopRoute, walletRoute, missionsRoute, profileRoute]);

export const router = createRouter({ routeTree });

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

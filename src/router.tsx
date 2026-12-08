import { createRootRoute, createRoute, createRouter, lazyRouteComponent, Outlet } from "@tanstack/react-router";
import { HiveShell } from "@/components/HiveShell";
import { HomePage } from "@/pages/Home";
// Home stays in the initial bundle (it is the first paint). Every other
// route is code-split so the first load does not download the Shop, Vault,
// Jars, Missions and Profile code before the shell can paint.
const JarsPage = lazyRouteComponent(() => import("@/pages/Jars"), "JarsPage");
const ShopPage = lazyRouteComponent(() => import("@/pages/Shop"), "ShopPage");
const WalletPage = lazyRouteComponent(() => import("@/pages/Wallet"), "WalletPage");
const MissionsPage = lazyRouteComponent(() => import("@/pages/Missions"), "MissionsPage");
const ProfilePage = lazyRouteComponent(() => import("@/pages/Profile"), "ProfilePage");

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

import { Link, useRouterState } from "@tanstack/react-router";
import { Flower, Hexagon, Landmark, Sprout, Store } from "lucide-react";
import { FlowerMark } from "@/components/FlowerMark";
import { useHive } from "@/lib/state";
import { cn } from "@/lib/utils";
import { useEffect, type ReactNode } from "react";

/** Fade out + remove the instant index.html splash once the app shell
    has committed its first paint. The splash covers the pre-mount blank
    (JS bundle download); the shell's own "Loading your hive…" line below
    still covers the server state fetch. If JS never runs, the splash
    simply stays — still better than a blank screen. */
function useRemoveSplash() {
  useEffect(() => {
    const el = document.getElementById("hive-splash");
    if (!el) return;
    el.classList.add("hive-splash--hide");
    const t = window.setTimeout(() => el.remove(), 500);
    return () => window.clearTimeout(t);
  }, []);
}

/**
 * Bottom nav — one clean bar, four equal tabs. Every tab always shows its
 * icon AND its label, so each destination reads at a glance. The active tab
 * is a solid amber pill with dark text; inactive tabs are muted. Each tab is
 * at least 56px tall (comfortable touch target, well above 44px).
 */
function NavItem({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = pathname === to;
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl py-2 transition-colors",
        active
          ? "bg-gradient-to-br from-[#ffc700] via-[#ff9d00] to-[#ff6b1a] text-[#1a0e00] shadow-[0_4px_16px_rgb(255_157_0/0.4)]"
          : "text-[#b3a893] hover:text-[#fff6e0]",
      )}
    >
      <span className="shrink-0">{icon}</span>
      <span className="text-[10px] font-extrabold uppercase tracking-wider">{label}</span>
    </Link>
  );
}

export function HiveShell({ children }: { children: ReactNode }) {
  const { state, mode, loading, error, dismissError, refresh } = useHive();
  useRemoveSplash();
  // Layout: the shell is exactly one viewport tall. The scroll area
  // (main) is a flex child that ends ABOVE the nav, and the nav is a
  // normal-flow sibling at the bottom — never a fixed overlay. Content
  // can therefore never slide under the nav while scrolling (v0.8).
  return (
    <div className="hive-sunset hive-grain mx-auto flex h-dvh w-full max-w-md flex-col overflow-hidden bg-background">
      <header className="flex shrink-0 items-center justify-between px-4 pt-5">
        <Link to="/" className="flex items-center gap-2 text-[#fff6e0]">
          <FlowerMark size={34} />
          <span className="font-display text-2xl tracking-wide">HIVE</span>
        </Link>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-bold">
            <Flower size={13} className="text-[#ffc700]" /> {state.petals} petals
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-1 text-xs font-bold">
            <Hexagon size={13} className="text-[#ff6b1a]" /> {state.coins.toLocaleString()} NCTR
          </span>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto px-4 pb-6 pt-4">
        {loading && (
          <p className="mb-3 rounded-2xl border border-border bg-card p-3 text-center text-sm text-muted-foreground">
            Loading your hive…
          </p>
        )}
        {!loading && mode === "demo" && (
          <p className="mb-3 rounded-2xl border border-[#ffc700]/40 bg-[#ffc700]/10 p-3 text-center text-xs font-bold text-[#ffc700]">
            Demo mode — open HIVE inside Telegram for your real hive. Demo balances are not real.
          </p>
        )}
        {!loading && error && (
          <div className="mb-3 rounded-2xl border border-[#e10600]/50 bg-[#e10600]/10 p-3 text-sm">
            <p className="font-bold text-[#ff8a7a]">{error}</p>
            <div className="mt-2 flex gap-2">
              <button type="button" onClick={() => void refresh()} className="rounded-full bg-[#ffc700] px-3 py-1 text-xs font-black text-black">
                Retry
              </button>
              <button type="button" onClick={dismissError} className="rounded-full bg-secondary px-3 py-1 text-xs font-bold">
                Dismiss
              </button>
            </div>
          </div>
        )}
        {children}
      </main>

      <nav aria-label="Main navigation" className="shrink-0 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-1">
        <div className="flex gap-1 rounded-3xl border border-[#ffc700]/25 bg-[#171310]/95 p-1.5 shadow-[0_12px_40px_rgb(0_0_0/0.6)] backdrop-blur-xl">
          <NavItem to="/" label="Forage" icon={<Sprout size={22} />} />
          <NavItem to="/jars" label="Jars" icon={<Hexagon size={22} />} />
          <NavItem to="/shop" label="Shop" icon={<Store size={22} />} />
          <NavItem to="/wallet" label="Vault" icon={<Landmark size={22} />} />
        </div>
      </nav>
    </div>
  );
}

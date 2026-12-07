import { Link, useRouterState } from "@tanstack/react-router";
import { Flower, Hexagon, Landmark, Sprout, Store } from "lucide-react";
import { FlowerMark } from "@/components/FlowerMark";
import { useHive } from "@/lib/state";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

/**
 * Floating sunset dock — detached from the screen edge, not a glued bar.
 * Inactive tabs are icon-only; the active tab expands into a sunset
 * gradient pill with its label. The central flower medallion is raised
 * above the pill like a real button.
 */
function NavItem({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = pathname === to;
  return (
    <Link
      to={to}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full transition-all duration-300",
        active
          ? "bg-gradient-to-br from-[#ff6b1a] via-[#e10600] to-[#ffc700] px-3 text-[#1a0e00] shadow-[0_4px_16px_rgb(255_107_26/0.45)]"
          : "px-2 text-[#b3a893] hover:text-[#fff6e0]",
      )}
    >
      <span className="shrink-0">{icon}</span>
      <span
        className={cn(
          "overflow-hidden whitespace-nowrap text-[11px] font-extrabold uppercase tracking-wider transition-all duration-300",
          active ? "max-w-16 opacity-100" : "max-w-0 opacity-0",
        )}
      >
        {label}
      </span>
    </Link>
  );
}

export function HiveShell({ children }: { children: ReactNode }) {
  const { state, mode, loading, error, dismissError, refresh } = useHive();
  return (
    <div className="hive-sunset hive-grain mx-auto flex min-h-dvh w-full max-w-md flex-col bg-background">
      <header className="flex items-center justify-between px-4 pt-5">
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

      <main className="flex-1 px-4 pb-28 pt-4">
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

      <nav
        aria-label="Main navigation"
        className="fixed bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 z-40 w-[calc(100%-2rem)] max-w-md -translate-x-1/2"
      >
        {/* 1px sunset gradient border around the glass pill */}
        <div className="rounded-full bg-gradient-to-r from-[#ff6b1a] via-[#e10600] to-[#ffc700] p-px shadow-[0_12px_40px_rgb(255_107_26/0.25),0_4px_16px_rgb(0_0_0/0.6)]">
          <div className="flex items-center justify-between rounded-full bg-[#171310]/90 px-2 py-2 backdrop-blur-xl">
            <NavItem to="/" label="Forage" icon={<Sprout size={20} />} />
            <NavItem to="/jars" label="Jars" icon={<Hexagon size={20} />} />
            <Link
              to="/"
              aria-label="Forage now"
              className="hive-medallion mx-1 flex h-14 w-14 shrink-0 -translate-y-3 items-center justify-center rounded-full text-white"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#0e0c0a]">
                <FlowerMark size={30} />
              </span>
            </Link>
            <NavItem to="/shop" label="Shop" icon={<Store size={20} />} />
            <NavItem to="/wallet" label="Vault" icon={<Landmark size={20} />} />
          </div>
        </div>
      </nav>
    </div>
  );
}

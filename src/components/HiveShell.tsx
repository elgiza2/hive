import { Link, useRouterState } from "@tanstack/react-router";
import { Flower, Hexagon, Landmark, Play, Store } from "lucide-react";
import { FlowerMark } from "@/components/FlowerMark";
import { useHive } from "@/lib/state";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

function NavItem({ to, label, icon }: { to: string; label: string; icon: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = pathname === to;
  return (
    <Link
      to={to}
      className={cn(
        "flex flex-col items-center gap-1 px-2 py-1 text-[10px] font-bold uppercase tracking-wider",
        active ? "text-[#ffc700]" : "text-muted-foreground",
      )}
    >
      {icon}
      {label}
    </Link>
  );
}

export function HiveShell({ children }: { children: ReactNode }) {
  const { state } = useHive();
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

      <main className="flex-1 px-4 pb-32 pt-4">
        {children}
      </main>

      <nav className="fixed bottom-0 left-1/2 z-40 flex w-full max-w-md -translate-x-1/2 items-end justify-between border-t border-border bg-[#0e0c0a]/95 px-4 pb-4 pt-2 backdrop-blur">
        <NavItem to="/" label="Forage" icon={<Play size={20} />} />
        <NavItem to="/jars" label="Jars" icon={<Hexagon size={20} />} />
        <Link
          to="/"
          className="relative -top-5 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-[#ff6b1a] via-[#e10600] to-[#ffc700] text-white shadow-[0_8px_32px_rgb(255_107_26/0.5)]"
          aria-label="Forage now"
        >
          <FlowerMark size={34} />
        </Link>
        <NavItem to="/shop" label="Shop" icon={<Store size={20} />} />
        <NavItem to="/wallet" label="Vault" icon={<Landmark size={20} />} />
      </nav>
    </div>
  );
}

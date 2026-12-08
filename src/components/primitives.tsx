import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Frameless section container. Hamza: no dark rounded card frames —
 * sections are separated by spacing and typography, not boxes. The old
 * rounded-3xl / border / bg-card / shadow frame was removed (v0.8).
 * `border-*` color overrides in className are harmless: with no border
 * width there is no visible border.
 */
export function PosterCard({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("p-4", className)}>{children}</div>;
}

export function Chip({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function BigButton({
  children,
  onClick,
  disabled,
  variant = "sunset",
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  variant?: "sunset" | "cream" | "ghost";
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-base font-bold transition active:scale-[0.98] disabled:opacity-40",
        variant === "sunset" &&
          "bg-gradient-to-r from-[#ff6b1a] via-[#e10600] to-[#ffc700] text-white shadow-[0_8px_32px_rgb(255_107_26/0.35)]",
        variant === "cream" && "bg-[#fff6e0] text-[#0e0c0a]",
        variant === "ghost" && "border border-border bg-secondary text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Circular progress ring (foraging session). */
export function Ring({
  progress,
  size = 220,
  stroke = 12,
  children,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#26201a" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#hive-ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, Math.max(0, progress)))}
        />
        <defs>
          <linearGradient id="hive-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ff6b1a" />
            <stop offset="55%" stopColor="#e10600" />
            <stop offset="100%" stopColor="#ffc700" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/** Bottom sheet for reveals. */
export function HiveSheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/70" />
      <div className="relative w-full max-w-md rounded-t-[28px] border border-border bg-card p-5 pb-8 jar-burst">
        <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border" />
        {children}
      </div>
    </div>
  );
}

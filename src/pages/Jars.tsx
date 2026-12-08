import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Flower, Sparkles } from "lucide-react";
import { useHive } from "@/lib/state";
import { JAR_DAILY_CAP } from "@/lib/economy";
import { JAR_ODDS, JAR_TIERS, type JarTier } from "@/lib/honeyjar";
import { JAR_IMAGES } from "@/lib/hive-images";
import { BigButton, Chip, HiveSheet, PosterCard } from "@/components/primitives";
import type { JarOpenResult } from "@/lib/state";

const RARITY_COLOR: Record<string, string> = {
  Common: "#b3a893",
  Rare: "#7fc4ff",
  Epic: "#c77dff",
  Legendary: "#ffc700",
};

export function JarsPage() {
  const { state, busy, claimDailyPetal, openJar } = useHive();
  const [opening, setOpening] = useState<JarTier | null>(null);
  const [reveal, setReveal] = useState<(JarOpenResult & { jar: JarTier }) | null>(null);
  const claimedToday = state.petalsDay === new Date().toISOString().slice(0, 10);
  const maxForTier = (tier: JarTier) => JAR_TIERS.find((t) => t.tier === tier)?.ranges.Legendary[1] ?? 0;

  const handleOpen = (tier: JarTier) => {
    setOpening(tier);
    setTimeout(() => {
      void openJar(tier).then((result) => {
        setOpening(null);
        if (result) setReveal({ ...result, jar: tier });
      });
    }, 650);
  };

  return (
    <div className="flex flex-col gap-4">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">HIVE / HONEY JARS — VOL. 01</p>
        <h1 className="font-display mt-1 text-4xl leading-none text-[#fff6e0]">
          OPEN THE JAR.
          <br />
          TASTE THE GOLD.
        </h1>
      </section>

      {/* Petal balance + daily claim */}
      <PosterCard className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Flower size={28} className="text-[#ffc700]" />
          <div>
            <p className="font-display text-3xl leading-none">
              {state.petals} <span className="text-base text-[#ffc700]">PETALS</span>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Petals open jars · 1 free petal every day</p>
          </div>
        </div>
        <BigButton variant="cream" className="w-auto px-4 py-2.5 text-sm" disabled={claimedToday || busy} onClick={() => void claimDailyPetal()}>
          {claimedToday ? "Claimed ✓" : "Free petal"}
        </BigButton>
      </PosterCard>

      {/* Today's luck progress */}
      <div className="rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider">
          <span className="text-muted-foreground">Today's honey</span>
          <span className="text-[#ffc700]">{state.jarsEarnedToday} / {JAR_DAILY_CAP} NCTR</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#ff6b1a] via-[#e10600] to-[#ffc700]"
            style={{ width: `${Math.min(100, (state.jarsEarnedToday / JAR_DAILY_CAP) * 100)}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {state.jarsOpenedToday} jar{state.jarsOpenedToday === 1 ? "" : "s"} opened today · rewards land instantly
        </p>
      </div>

      {/* Jar showcase */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-display text-xl">PICK A JAR</h2>
          <Chip>Swipe →</Chip>
        </div>
        <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1 [scrollbar-width:none]">
          {JAR_TIERS.map((tier) => (
            <article key={tier.tier} className="w-[86%] shrink-0 snap-center overflow-hidden rounded-3xl border border-border bg-card">
              <div className={opening === tier.tier ? "jar-shake jar-glow" : ""}>
                <img src={JAR_IMAGES[tier.tier]} alt={tier.name} className="hive-art hive-art-fade aspect-[4/3] w-full object-cover" />
              </div>
              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl leading-none">{tier.name}</h3>
                  {tier.tier === "royal" && (
                    <span className="rounded-full bg-[#ffc700] px-2 py-0.5 text-[10px] font-black uppercase text-black">Best value</span>
                  )}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{tier.tagline}</p>
                <p className="font-display mt-3 text-3xl text-[#ffc700]">
                  UP TO {maxForTier(tier.tier)} NCTR
                </p>
                <p className="text-xs text-muted-foreground">
                  Common {tier.ranges.Common[0]}–{tier.ranges.Common[1]} · Rare {tier.ranges.Rare[0]}–{tier.ranges.Rare[1]} · Epic{" "}
                  {tier.ranges.Epic[0]}–{tier.ranges.Epic[1]} · Legendary {tier.ranges.Legendary[0]}–{tier.ranges.Legendary[1]}
                </p>
                <div className="mt-4">
                  <BigButton onClick={() => handleOpen(tier.tier)} disabled={state.petals < tier.cost || opening != null || busy}>
                    {opening === tier.tier ? "Opening…" : `Open · ${tier.cost} petal${tier.cost === 1 ? "" : "s"}`}
                  </BigButton>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Odds board */}
      <PosterCard>
        <h2 className="font-display text-xl">WHAT'S INSIDE</h2>
        <div className="mt-3 flex flex-col gap-3">
          {JAR_ODDS.map((o) => (
            <div key={o.rarity} className="flex items-center gap-3">
              <span
                className="w-24 rounded-md px-2 py-1 text-center text-[11px] font-black uppercase tracking-wider"
                style={{ backgroundColor: `${RARITY_COLOR[o.rarity]}22`, color: RARITY_COLOR[o.rarity] }}
              >
                {o.rarity}
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                <div className="h-full rounded-full bg-[#ffc700]" style={{ width: `${Math.max(6, o.chance)}%` }} />
              </div>
              <span className="font-display w-12 text-right text-lg">{o.chance}%</span>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Prizes land instantly in your balance. Legendary is 3 in 100 — the queen saves the best for the patient.
        </p>
        <Link to="/shop" className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#ffc700]">
          <Sparkles size={15} /> Need petals? Get a petal pack in the Shop →
        </Link>
      </PosterCard>

      {/* Reveal sheet */}
      <HiveSheet open={reveal != null} onClose={() => setReveal(null)}>
        {reveal && (
          <div className="jar-burst text-center">
            <img src={JAR_IMAGES[reveal.jar]} alt="Opened jar" className="hive-art hive-art-fade mx-auto aspect-[4/3] w-56 object-cover" />
            <p
              className="mt-3 inline-block rounded-md px-3 py-1 text-xs font-black uppercase tracking-widest"
              style={{ backgroundColor: `${RARITY_COLOR[reveal.rarity]}22`, color: RARITY_COLOR[reveal.rarity] }}
            >
              {reveal.rarity}
            </p>
            <p className="font-display mt-2 text-6xl text-[#ffc700]">+{reveal.amount} NCTR</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {reveal.petalsLeft} petal{reveal.petalsLeft === 1 ? "" : "s"} left · {reveal.earnedToday} / {JAR_DAILY_CAP} NCTR today
            </p>
            <div className="mt-4 flex gap-2">
              <BigButton onClick={() => setReveal(null)}>Keep going</BigButton>
              {reveal.petalsLeft === 0 && (
                <BigButton variant="ghost" onClick={() => setReveal(null)}>
                  Get petals
                </BigButton>
              )}
            </div>
          </div>
        )}
      </HiveSheet>
    </div>
  );
}

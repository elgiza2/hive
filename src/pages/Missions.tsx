import { Check } from "lucide-react";
import { useHive } from "@/lib/state";
import { MISSIONS } from "@/lib/missions";
import { BigButton, PosterCard } from "@/components/primitives";

export function MissionsPage() {
  const { state, busy, completeMission } = useHive();
  return (
    <div className="flex flex-col gap-4">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">HIVE / MISSIONS</p>
        <h1 className="font-display mt-1 text-4xl leading-none text-[#fff6e0]">WORK FOR THE HIVE</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Finish missions, earn NCTR. Every reward is verified on the server before it lands.
        </p>
      </section>

      {MISSIONS.map((m) => {
        const done = state.completedMissions.includes(m.id);
        return (
          <PosterCard key={m.id} className="flex items-center justify-between gap-3">
            <div>
              <p className="font-display text-xl leading-none">{m.title}</p>
              <p className="mt-1 text-xs text-muted-foreground">{m.detail}</p>
              <p className="mt-1 text-xs font-bold text-[#ffc700]">+{m.rewardNctr} NCTR</p>
            </div>
            {done ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ffc700] px-3 py-1.5 text-xs font-black text-black">
                <Check size={13} /> Done
              </span>
            ) : (
              <BigButton variant="cream" className="w-auto px-4 py-2 text-sm" disabled={busy} onClick={() => void completeMission(m.id, m.rewardNctr)}>
                Claim
              </BigButton>
            )}
          </PosterCard>
        );
      })}

      <PosterCard className="text-center">
        <p className="text-sm text-muted-foreground">
          {state.completedMissions.length} / {MISSIONS.length} missions done ·{" "}
          {state.completedMissions.reduce((t, id) => t + (MISSIONS.find((m) => m.id === id)?.rewardNctr ?? 0), 0)} NCTR earned
        </p>
      </PosterCard>
    </div>
  );
}

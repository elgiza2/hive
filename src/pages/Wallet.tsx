import { ArrowLeftRight, Banknote, Hexagon, Landmark } from "lucide-react";
import { useHive } from "@/lib/state";
import { checkWithdrawal, MIN_WITHDRAWAL, WITHDRAWAL_FEE } from "@/lib/economy";
import { HIVE_IMAGES } from "@/lib/hive-images";
import { BigButton, PosterCard } from "@/components/primitives";

const STEPS = [
  { key: "fee", title: "Pay the 0.5 TON fee", detail: "One-time verification fee, paid first." },
  { key: "bee", title: "Own a Bee", detail: "Adopt any collectible bee in the Shop." },
  { key: "ads", title: "Watch 2 ads", detail: "Two short ads after inviting friends." },
  { key: "balance", title: "Reach 150 NCTR", detail: "Minimum balance for NCTR withdrawals." },
  { key: "ready", title: "Withdraw", detail: "Your HONEY is ready to leave the hive." },
] as const;

export function WalletPage() {
  const { state, setFeePaid } = useHive();
  const check = checkWithdrawal({
    balance: state.coins,
    asset: "NCTR",
    feePaid: state.feePaid,
    referrals: state.referrals,
    purchasedBee: state.beePurchases.length > 0,
    adsWatched: state.adsWatched,
  });
  const currentStepIndex = STEPS.findIndex((s) => s.key === check.nextStep);

  return (
    <div className="flex flex-col gap-4">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">HIVE / VAULT</p>
        <h1 className="font-display mt-1 text-4xl leading-none text-[#fff6e0]">YOUR HONEY VAULT</h1>
      </section>

      {/* Membership card */}
      <div className="relative overflow-hidden rounded-3xl border border-[#ffc700]/40 bg-gradient-to-br from-[#1a1512] via-[#2a1c0e] to-[#0e0c0a] p-5">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2">
            <Landmark size={20} className="text-[#ffc700]" />
            <span className="font-display text-xl">HIVE MEMBER</span>
          </span>
          <img src={HIVE_IMAGES.queenBee} alt="Queen bee" className="h-12 w-12 rounded-full object-cover" />
        </div>
        <div className="mt-5 flex items-end justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">NECTAR balance</p>
            <p className="font-display text-4xl text-[#fff6e0]">
              {state.coins.toLocaleString()} <span className="text-lg text-[#ffc700]">NCTR</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">Honey</p>
            <p className="font-display text-2xl text-[#ffc700]">{state.honey.toLocaleString()} HONEY</p>
          </div>
        </div>
        <p className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <Hexagon size={13} className="text-[#ff6b1a]" /> 1 NCTR ≈ live market rate · convert, then withdraw in TON
        </p>
      </div>

      {/* Fee card — the fee is the hero */}
      <PosterCard className="border-[#ffc700]/40">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#ffc700]">Withdrawal fee</p>
        <p className="font-display mt-1 text-5xl text-[#fff6e0]">
          0.5 <span className="text-2xl text-[#ffc700]">TON</span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          One-time verification fee. Pay it once and the vault opens for every future withdrawal.
        </p>
        <div className="mt-4">
          {state.feePaid ? (
            <BigButton variant="ghost" disabled>
              Fee paid ✓
            </BigButton>
          ) : (
            <BigButton onClick={setFeePaid}>
              <Banknote size={18} /> Pay 0.5 TON fee
            </BigButton>
          )}
        </div>
      </PosterCard>

      {/* Convert / withdraw tiles */}
      <div className="grid grid-cols-2 gap-2">
        <PosterCard className="p-4 text-center">
          <ArrowLeftRight size={20} className="mx-auto text-[#ffc700]" />
          <p className="font-display mt-2 text-lg leading-none">CONVERT</p>
          <p className="mt-1 text-xs text-muted-foreground">NCTR → HONEY at live prices</p>
        </PosterCard>
        <PosterCard className="p-4 text-center">
          <Banknote size={20} className="mx-auto text-[#ffc700]" />
          <p className="font-display mt-2 text-lg leading-none">WITHDRAW</p>
          <p className="mt-1 text-xs text-muted-foreground">HONEY → TON wallet</p>
        </PosterCard>
      </div>

      {/* Withdrawal checklist */}
      <PosterCard>
        <h2 className="font-display text-xl">WITHDRAWAL CHECKLIST</h2>
        <div className="mt-3 flex flex-col gap-3">
          {STEPS.map((step, i) => {
            const done = i < currentStepIndex || check.nextStep === "ready";
            const current = i === currentStepIndex && check.nextStep !== "ready";
            return (
              <div key={step.key} className="flex items-start gap-3">
                <span
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-black ${
                    done ? "bg-[#ffc700] text-black" : current ? "bg-[#ff6b1a] text-white" : "bg-secondary text-muted-foreground"
                  }`}
                >
                  {done ? "✓" : i + 1}
                </span>
                <div>
                  <p className={`text-sm font-bold ${done ? "text-muted-foreground line-through" : ""}`}>{step.title}</p>
                  <p className="text-xs text-muted-foreground">{step.detail}</p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Minimum withdrawal: {MIN_WITHDRAWAL} NCTR (HONEY needs only a positive balance). Fee collection stays disabled
          while payout fulfillment is unavailable.
        </p>
      </PosterCard>
    </div>
  );
}

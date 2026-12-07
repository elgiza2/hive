import { useState } from "react";
import { ArrowLeftRight, Banknote, Hexagon, Landmark } from "lucide-react";
import { TonConnectButton, useTonConnectUI } from "@tonconnect/ui-react";
import { useHive } from "@/lib/state";
import { checkWithdrawal, MIN_WITHDRAWAL, WITHDRAWAL_FEE } from "@/lib/economy";
import { HIVE_IMAGES } from "@/lib/hive-images";
import { commentPayload, tonToNanoString } from "@/lib/ton";
import { BigButton, PosterCard } from "@/components/primitives";

const STEPS = [
  { key: "fee", title: "Pay the 0.5 TON fee", detail: "One-time verification fee, paid first." },
  { key: "bee", title: "Own a Bee", detail: "Adopt any collectible bee in the Shop." },
  { key: "ads", title: "Watch 2 ads", detail: "Two short ads after inviting friends." },
  { key: "balance", title: "Reach 150 NCTR", detail: "Minimum balance for NCTR withdrawals." },
  { key: "ready", title: "Withdraw", detail: "Your HONEY is ready to leave the hive." },
] as const;

export function WalletPage() {
  const { state, mode, busy, config, createOrder, verifyPayment, convert, requestWithdrawal } = useHive();
  const [tonConnectUI] = useTonConnectUI();
  const [notice, setNotice] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [feeOrderId, setFeeOrderId] = useState<string | null>(null);
  const [convertAmount, setConvertAmount] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawAddress, setWithdrawAddress] = useState("");
  const [withdrawAsset, setWithdrawAsset] = useState<"NCTR" | "HONEY">("NCTR");

  const check = checkWithdrawal({
    balance: state.coins,
    asset: "NCTR",
    feePaid: state.feePaid,
    referrals: state.referrals,
    purchasedBee: state.beePurchases.length > 0,
    adsWatched: state.adsWatched,
  });
  const currentStepIndex = STEPS.findIndex((s) => s.key === check.nextStep);

  const payFee = async () => {
    setNotice(null);
    if (mode === "demo") {
      setNotice("Real payments need your real hive — open HIVE inside Telegram.");
      return;
    }
    if (!config?.merchantConfigured) {
      setNotice("Payments are not configured yet — the merchant wallet is being connected.");
      return;
    }
    setPaying(true);
    let sentOrderId: string | null = null;
    try {
      const quote = await createOrder("fee");
      await tonConnectUI.sendTransaction({
        validUntil: Math.floor(Date.now() / 1000) + 300,
        messages: [
          {
            address: quote.merchantWallet,
            amount: tonToNanoString(quote.amountTon),
            payload: commentPayload(quote.comment),
          },
        ],
      });
      sentOrderId = quote.orderId;
      setFeeOrderId(sentOrderId);
      await verifyPayment("fee", quote.orderId);
      setFeeOrderId(null);
      setNotice("Fee confirmed on-chain — the vault is open.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Payment failed.";
      setNotice(sentOrderId ? "Fee payment sent — tap Verify below once the chain confirms it." : message);
    } finally {
      setPaying(false);
    }
  };

  const verifyFee = async () => {
    if (!feeOrderId) return;
    setPaying(true);
    try {
      await verifyPayment("fee", feeOrderId);
      setFeeOrderId(null);
      setNotice("Fee confirmed on-chain — the vault is open.");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Fee payment not found yet — try again in a few seconds.");
    } finally {
      setPaying(false);
    }
  };

  const doConvert = async () => {
    const amount = Number(convertAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("Enter an NCTR amount to convert.");
      return;
    }
    setNotice(null);
    await convert(amount);
  };

  const doWithdraw = async () => {
    const amount = Number(withdrawAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice("Enter an amount to withdraw.");
      return;
    }
    if (!withdrawAddress.trim()) {
      setNotice("Enter your TON wallet address.");
      return;
    }
    setNotice(null);
    await requestWithdrawal(withdrawAsset, amount, withdrawAddress.trim());
    setNotice("Withdrawal request recorded — payouts are processed manually by the HIVE team after review.");
  };

  const busyAll = busy || paying;

  return (
    <div className="flex flex-col gap-4">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">HIVE / VAULT</p>
        <h1 className="font-display mt-1 text-4xl leading-none text-[#fff6e0]">YOUR HONEY VAULT</h1>
        <div className="mt-3">
          <TonConnectButton />
        </div>
      </section>

      {notice && (
        <p className="rounded-2xl border border-[#ffc700]/40 bg-[#ffc700]/10 p-3 text-sm font-bold text-[#ffc700]">{notice}</p>
      )}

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
            <BigButton onClick={() => void payFee()} disabled={busyAll}>
              <Banknote size={18} /> Pay 0.5 TON fee
            </BigButton>
          )}
          {feeOrderId && (
            <BigButton variant="ghost" className="mt-2" disabled={busyAll} onClick={() => void verifyFee()}>
              Verify fee payment
            </BigButton>
          )}
        </div>
      </PosterCard>

      {/* Convert */}
      <PosterCard>
        <div className="flex items-center gap-2">
          <ArrowLeftRight size={20} className="text-[#ffc700]" />
          <h2 className="font-display text-xl">CONVERT NCTR → HONEY</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">Conversion uses live prices and is credited by the server.</p>
        <div className="mt-3 flex gap-2">
          <input
            type="number"
            min={0}
            inputMode="decimal"
            value={convertAmount}
            onChange={(e) => setConvertAmount(e.target.value)}
            placeholder={`Max ${state.coins.toLocaleString()} NCTR`}
            className="min-w-0 flex-1 rounded-2xl border border-border bg-secondary px-3 py-2 text-sm outline-none"
          />
          <BigButton className="w-auto px-4" disabled={busyAll} onClick={() => void doConvert()}>
            Convert
          </BigButton>
        </div>
      </PosterCard>

      {/* Withdraw */}
      <PosterCard>
        <div className="flex items-center gap-2">
          <Banknote size={20} className="text-[#ffc700]" />
          <h2 className="font-display text-xl">WITHDRAW</h2>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Withdrawals are paid out manually by the HIVE team after review — no instant payout is guaranteed.
        </p>
        <div className="mt-3 flex gap-2">
          <select
            value={withdrawAsset}
            onChange={(e) => setWithdrawAsset(e.target.value as "NCTR" | "HONEY")}
            className="rounded-2xl border border-border bg-secondary px-3 py-2 text-sm outline-none"
          >
            <option value="NCTR">NCTR</option>
            <option value="HONEY">HONEY</option>
          </select>
          <input
            type="number"
            min={0}
            inputMode="decimal"
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            placeholder="Amount"
            className="min-w-0 flex-1 rounded-2xl border border-border bg-secondary px-3 py-2 text-sm outline-none"
          />
        </div>
        <input
          type="text"
          value={withdrawAddress}
          onChange={(e) => setWithdrawAddress(e.target.value)}
          placeholder="Your TON wallet address (UQ…)"
          className="mt-2 w-full rounded-2xl border border-border bg-secondary px-3 py-2 text-sm outline-none"
        />
        <BigButton className="mt-3" disabled={busyAll || !check.allowed} onClick={() => void doWithdraw()}>
          Request withdrawal
        </BigButton>
        {(state.withdrawalRequests ?? []).length > 0 && (
          <div className="mt-3 flex flex-col gap-2">
            {(state.withdrawalRequests ?? []).map((r) => (
              <p key={r.id} className="rounded-xl bg-secondary p-2 text-xs">
                {r.amount} {r.asset} → {r.address.slice(0, 10)}… · {r.status}
              </p>
            ))}
          </div>
        )}
      </PosterCard>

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
          Minimum withdrawal: {MIN_WITHDRAWAL} NCTR (HONEY needs only a positive balance). Withdrawals are processed
          manually — the fee never buys a guaranteed instant payout.
        </p>
      </PosterCard>
    </div>
  );
}

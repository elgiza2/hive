import { useState } from "react";
import { ArrowLeftRight, Banknote, Play } from "lucide-react";
import { TonConnectButton, useTonConnectUI } from "@tonconnect/ui-react";
import { useHive } from "@/lib/state";
import { checkWithdrawal, CONVERT_HONEY_PER_GRAM, CONVERT_NCTR_PER_GRAM, CONVERT_NCTR_PER_HONEY, WITHDRAWAL_ADS } from "@/lib/economy";
import { HIVE_IMAGES } from "@/lib/hive-images";
import { commentPayload, tonToNanoString } from "@/lib/ton";
import { BigButton, PosterCard } from "@/components/primitives";

export function WalletPage() {
  const { state, mode, busy, config, createOrder, verifyPayment, convert, convertToGram, requestWithdrawal, watchAd } = useHive();
  const [tonConnectUI] = useTonConnectUI();
  const [notice, setNotice] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [watchingAd, setWatchingAd] = useState(false);
  const [feeOrderId, setFeeOrderId] = useState<string | null>(null);
  const [convertAmount, setConvertAmount] = useState("");
  const [gramConvertAmount, setGramConvertAmount] = useState("");
  const [gramConvertSource, setGramConvertSource] = useState<"NCTR" | "HONEY">("NCTR");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawAddress, setWithdrawAddress] = useState("");
  const [withdrawAsset, setWithdrawAsset] = useState<"NCTR" | "HONEY" | "GRAM">("NCTR");

  // The withdrawal check follows the SELECTED asset (NCTR needs 150;
  // HONEY and GRAM need just a positive balance).
  const withdrawBalance = withdrawAsset === "NCTR" ? state.coins : withdrawAsset === "HONEY" ? state.honey : (state.gram ?? 0);
  const check = checkWithdrawal({
    balance: withdrawBalance,
    asset: withdrawAsset,
    feePaid: state.feePaid,
    referrals: state.referrals,
    purchasedBee: state.beePurchases.length > 0,
    adsWatched: state.adsWatched,
  });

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

  const doConvertToGram = async () => {
    const amount = Number(gramConvertAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setNotice(`Enter a ${gramConvertSource} amount to convert to GRAM.`);
      return;
    }
    setNotice(null);
    await convertToGram(amount, gramConvertSource);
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

  const convertNum = Number(convertAmount);
  const convertPreview =
    Number.isFinite(convertNum) && convertNum > 0
      ? Math.floor((Math.min(convertNum, state.coins) / CONVERT_NCTR_PER_HONEY) * 1e6) / 1e6
      : 0;

  const gramConvertNum = Number(gramConvertAmount);
  const gramConvertRate = gramConvertSource === "NCTR" ? CONVERT_NCTR_PER_GRAM : CONVERT_HONEY_PER_GRAM;
  const gramConvertSourceBalance = gramConvertSource === "NCTR" ? state.coins : state.honey;
  const gramConvertPreview =
    Number.isFinite(gramConvertNum) && gramConvertNum > 0
      ? Math.floor((Math.min(gramConvertNum, gramConvertSourceBalance) / gramConvertRate) * 1e6) / 1e6
      : 0;

  const busyAll = busy || paying;

  const doWatchAd = async () => {
    setNotice(null);
    setWatchingAd(true);
    try {
      await watchAd();
      setNotice("Ad watched — +1 toward your withdrawal.");
    } finally {
      setWatchingAd(false);
    }
  };

  const adsReady = config?.adsConfigured === true;

  return (
    <div className="flex flex-col gap-6">
      {/* Hero — the jar floats on the page background. No image box, no
          crop, no dark gradient overlay: the old 4:3 banner + overlay read
          as a dark rectangle with a sharp bottom edge even though the
          pixels are transparent. Headline lives below the art, in flow. */}
      <section className="flex flex-col items-center pt-2 text-center">
        <img
          src={HIVE_IMAGES.jarRoyal}
          alt="A royal glass jar glowing with golden honey"
          className="hive-art hive-float w-full max-w-[320px]"
        />
        <p className="mt-2 text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">HIVE / VAULT</p>
        <h1 className="font-display mt-1 text-5xl leading-[0.95] text-[#fff6e0]">
          YOUR HONEY
          <br />
          <span className="text-[#ffc700]">VAULT.</span>
        </h1>
        <p className="mt-2 max-w-[300px] text-sm text-[#fff6e0]/85">
          Your NECTAR and HONEY, kept safe. Convert, then take it home.
        </p>
      </section>

      <div>
        <TonConnectButton />
      </div>

      {notice && (
        <p className="rounded-2xl border border-[#ffc700]/40 bg-[#ffc700]/10 p-4 text-sm font-bold text-[#ffc700]">{notice}</p>
      )}

      {/* Balances — two big, readable rows. No cramped side-by-side numbers. */}
      <PosterCard className="p-6">
        <div className="flex items-center gap-4">
          <img src={HIVE_IMAGES.nectarCoin} alt="Nectar coin" className="hive-art h-16 w-16 shrink-0 rounded-full object-cover" />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffc700]">Nectar balance</p>
            <p className="font-display mt-1 text-5xl leading-none text-[#fff6e0]">
              {state.coins.toLocaleString()} <span className="text-2xl text-[#ffc700]">NCTR</span>
            </p>
          </div>
        </div>
        <div className="my-5 h-px bg-border" />
        <div className="flex items-center gap-4">
          <img src={HIVE_IMAGES.jarRoyal} alt="Honey jar" className="hive-art hive-art-fade h-16 w-16 shrink-0 object-cover" />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffc700]">Honey</p>
            <p className="font-display mt-1 text-4xl leading-none text-[#ffc700]">
              {state.honey.toLocaleString()} <span className="text-xl">HONEY</span>
            </p>
          </div>
        </div>
        <div className="my-5 h-px bg-border" />
        <div className="flex items-center gap-4">
          <img src={HIVE_IMAGES.nectarCoin} alt="Gram coin" className="hive-art h-16 w-16 shrink-0 rounded-full object-cover" />
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffc700]">Gram</p>
            <p className="font-display mt-1 text-4xl leading-none text-[#ffc700]">
              {(state.gram ?? 0).toLocaleString()} <span className="text-xl">GRAM</span>
            </p>
          </div>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">Fixed rate: 10 NCTR = 1 HONEY = 1 GRAM · convert, then withdraw in TON</p>
      </PosterCard>

      {/* Fee — one big number, one big button. */}
      <PosterCard className="border-[#ffc700]/40 p-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#ffc700]">Withdrawal fee</p>
        <p className="font-display mt-2 text-6xl leading-none text-[#fff6e0]">
          0.5 <span className="text-3xl text-[#ffc700]">TON</span>
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          One-time verification fee. Pay it once and the vault opens for every future withdrawal.
        </p>
        <div className="mt-5">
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
            <BigButton variant="ghost" className="mt-3" disabled={busyAll} onClick={() => void verifyFee()}>
              Verify fee payment
            </BigButton>
          )}
        </div>
      </PosterCard>

      {/* Watch ads — a real rewarded ad counts toward the withdrawal. */}
      <PosterCard className="p-6">
        <div className="flex items-center gap-3">
          <Play size={24} className="text-[#ffc700]" />
          <h2 className="font-display text-2xl leading-none">WATCH ADS</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Watch a short ad — {state.adsWatched} / {WITHDRAWAL_ADS} watched toward your withdrawal. The ad
          network confirms every view on the server before it counts.
        </p>
        <div className="mt-4">
          <BigButton disabled={busyAll || watchingAd || !adsReady} onClick={() => void doWatchAd()}>
            <Play size={18} /> {watchingAd ? "Watching ad…" : "Watch ad"}
          </BigButton>
        </div>
        {!adsReady && (
          <p className="mt-3 text-sm text-muted-foreground">
            Ads are being connected — the ad network account is being set up. Check back soon.
          </p>
        )}
      </PosterCard>

      {/* Convert — roomy input, one clear action. */}
      <PosterCard className="p-6">
        <div className="flex items-center gap-3">
          <ArrowLeftRight size={24} className="text-[#ffc700]" />
          <h2 className="font-display text-2xl leading-none">CONVERT NCTR → HONEY</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Fixed rate: 10 NCTR = 1 HONEY · credited by the server.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <input
            type="number"
            min={0}
            inputMode="decimal"
            value={convertAmount}
            onChange={(e) => setConvertAmount(e.target.value)}
            placeholder={`Max ${state.coins.toLocaleString()} NCTR`}
            className="w-full rounded-2xl border border-border bg-secondary px-4 py-3.5 text-base outline-none"
          />
          <BigButton disabled={busyAll} onClick={() => void doConvert()}>
            Convert
          </BigButton>
        </div>
        {convertPreview > 0 && (
          <p className="mt-3 text-sm font-bold text-[#ffc700]">
            You&apos;ll get ≈ {convertPreview.toLocaleString()} HONEY
          </p>
        )}
      </PosterCard>

      {/* Convert to GRAM — same fixed value as HONEY, second withdrawable unit. */}
      <PosterCard className="p-6">
        <div className="flex items-center gap-3">
          <ArrowLeftRight size={24} className="text-[#ffc700]" />
          <h2 className="font-display text-2xl leading-none">CONVERT → GRAM</h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          Fixed rate: 10 NCTR = 1 GRAM · 1 HONEY = 1 GRAM · credited by the server. GRAM withdraws
          like HONEY — any positive balance, no minimum.
        </p>
        <div className="mt-4 flex flex-col gap-3">
          <div className="flex gap-3">
            <select
              value={gramConvertSource}
              onChange={(e) => setGramConvertSource(e.target.value as "NCTR" | "HONEY")}
              className="rounded-2xl border border-border bg-secondary px-4 py-3.5 text-base outline-none"
            >
              <option value="NCTR">NCTR</option>
              <option value="HONEY">HONEY</option>
            </select>
            <input
              type="number"
              min={0}
              inputMode="decimal"
              value={gramConvertAmount}
              onChange={(e) => setGramConvertAmount(e.target.value)}
              placeholder={`Max ${gramConvertSourceBalance.toLocaleString()} ${gramConvertSource}`}
              className="min-w-0 flex-1 rounded-2xl border border-border bg-secondary px-4 py-3.5 text-base outline-none"
            />
          </div>
          <BigButton disabled={busyAll} onClick={() => void doConvertToGram()}>
            Convert to GRAM
          </BigButton>
        </div>
        {gramConvertPreview > 0 && (
          <p className="mt-3 text-sm font-bold text-[#ffc700]">
            You&apos;ll get ≈ {gramConvertPreview.toLocaleString()} GRAM
          </p>
        )}
      </PosterCard>

      {/* Withdraw — stacked, roomy fields, one big action. */}
      <PosterCard className="p-6">
        <div className="flex items-center gap-3">
          <Banknote size={24} className="text-[#ffc700]" />
          <h2 className="font-display text-2xl leading-none">WITHDRAW</h2>
        </div>
        <div className="mt-4 flex gap-3">
          <select
            value={withdrawAsset}
            onChange={(e) => setWithdrawAsset(e.target.value as "NCTR" | "HONEY" | "GRAM")}
            className="rounded-2xl border border-border bg-secondary px-4 py-3.5 text-base outline-none"
          >
            <option value="NCTR">NCTR</option>
            <option value="HONEY">HONEY</option>
            <option value="GRAM">GRAM</option>
          </select>
          <input
            type="number"
            min={0}
            inputMode="decimal"
            value={withdrawAmount}
            onChange={(e) => setWithdrawAmount(e.target.value)}
            placeholder="Amount"
            className="min-w-0 flex-1 rounded-2xl border border-border bg-secondary px-4 py-3.5 text-base outline-none"
          />
        </div>
        <input
          type="text"
          value={withdrawAddress}
          onChange={(e) => setWithdrawAddress(e.target.value)}
          placeholder="Your TON wallet address (UQ…)"
          className="mt-3 w-full rounded-2xl border border-border bg-secondary px-4 py-3.5 text-base outline-none"
        />
        <BigButton className="mt-4" disabled={busyAll || !check.allowed} onClick={() => void doWithdraw()}>
          Request withdrawal
        </BigButton>
        {(state.withdrawalRequests ?? []).length > 0 && (
          <div className="mt-4 flex flex-col gap-2">
            {(state.withdrawalRequests ?? []).map((r) => (
              <p key={r.id} className="rounded-2xl bg-secondary p-3 text-sm">
                {r.amount} {r.asset} → {r.address.slice(0, 10)}… · {r.status}
              </p>
            ))}
          </div>
        )}
      </PosterCard>
    </div>
  );
}

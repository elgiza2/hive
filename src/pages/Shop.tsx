import { useState } from "react";
import { Flower, Hexagon, Zap } from "lucide-react";
import { TonConnectButton, useTonConnectUI } from "@tonconnect/ui-react";
import { useHive } from "@/lib/state";
import { SHOP_PRODUCTS, type ProductId } from "@/lib/shop";
import { BEES_FOR_SALE } from "@/lib/economy";
import { HIVE_IMAGES } from "@/lib/hive-images";
import { commentPayload, tonToNanoString } from "@/lib/ton";
import { BigButton, PosterCard } from "@/components/primitives";

const PRODUCT_ICON: Record<ProductId, React.ReactNode> = {
  pack: <Hexagon size={20} className="text-[#ffc700]" />,
  petals: <Flower size={20} className="text-[#ffc700]" />,
  boost: <Zap size={20} className="text-[#ff6b1a]" />,
};

const BEE_IMGS = [HIVE_IMAGES.scoutBee, HIVE_IMAGES.workerBee, HIVE_IMAGES.heroBee, HIVE_IMAGES.queenBee];

interface PendingOrder {
  kind: string;
  orderId: string;
  label: string;
}

export function ShopPage() {
  const { state, mode, busy, config, createOrder, verifyPayment } = useHive();
  const [tonConnectUI] = useTonConnectUI();
  const [pendingOrder, setPendingOrder] = useState<PendingOrder | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);

  const checkout = async (kind: string, label: string) => {
    setNotice(null);
    if (mode === "demo") {
      setNotice("Real checkout needs your real hive — open HIVE inside Telegram.");
      return;
    }
    if (!config?.merchantConfigured) {
      setNotice("Payments are not configured yet — the merchant wallet is being connected.");
      return;
    }
    setPaying(true);
    let sentOrder: PendingOrder | null = null;
    try {
      const quote = await createOrder(kind);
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
      // The transaction is sent — now verify it on-chain before granting.
      sentOrder = { kind, orderId: quote.orderId, label };
      setPendingOrder(sentOrder);
      await verifyPayment(kind, quote.orderId);
      setPendingOrder(null);
      setNotice(`${label} confirmed on-chain — enjoy!`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Payment failed.";
      // A sent-but-unverified payment stays pending so the user can verify it.
      if (sentOrder) {
        setPendingOrder(sentOrder);
        setNotice("Payment sent — tap Verify below once the chain confirms it.");
      } else {
        setNotice(message);
      }
    } finally {
      setPaying(false);
    }
  };

  const verifyPending = async () => {
    if (!pendingOrder) return;
    setPaying(true);
    try {
      await verifyPayment(pendingOrder.kind, pendingOrder.orderId);
      setPendingOrder(null);
      setNotice(`${pendingOrder.label} confirmed on-chain — enjoy!`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "Payment not found yet — try again in a few seconds.");
    } finally {
      setPaying(false);
    }
  };

  const busyAll = busy || paying;

  return (
    <div className="flex flex-col gap-4">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">HIVE / SHOP</p>
        <h1 className="font-display mt-1 text-4xl leading-none text-[#fff6e0]">STOCK THE HIVE</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Petal packs, forage boosts and collectible bees — paid in TON. The server freezes each order amount and
          verifies the payment on-chain before anything is granted.
        </p>
        <div className="mt-3">
          <TonConnectButton />
        </div>
      </section>

      {notice && (
        <p className="rounded-2xl border border-[#ffc700]/40 bg-[#ffc700]/10 p-3 text-sm font-bold text-[#ffc700]">{notice}</p>
      )}

      {pendingOrder && (
        <PosterCard className="border-[#ffc700]/40">
          <p className="text-sm font-bold">Payment sent — {pendingOrder.label}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Waiting for the chain to confirm it. Tap Verify — the reward lands only after on-chain verification.
          </p>
          <BigButton className="mt-3" disabled={busyAll} onClick={() => void verifyPending()}>
            Verify payment
          </BigButton>
        </PosterCard>
      )}

      {SHOP_PRODUCTS.map((p) => (
        <PosterCard key={p.id} className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-secondary">{PRODUCT_ICON[p.id]}</span>
            <div>
              <p className="font-display text-xl leading-none">{p.name}</p>
              <p className="mt-1 text-xs text-muted-foreground">{p.detail}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-display text-xl text-[#ffc700]">{p.ton} TON</p>
            <button
              type="button"
              disabled={busyAll}
              onClick={() => void checkout(p.id, p.name)}
              className="mt-1 rounded-full bg-gradient-to-r from-[#ff6b1a] to-[#ffc700] px-4 py-1.5 text-xs font-black uppercase text-black disabled:opacity-50"
            >
              Buy
            </button>
          </div>
        </PosterCard>
      ))}

      <section>
        <h2 className="font-display mb-2 text-xl">COLLECTIBLE BEES</h2>
        <p className="mb-3 text-sm text-muted-foreground">
          Each bee adds +0.5 NCTR to every foraging session. Own a bee to unlock withdrawals.
        </p>
        <div className="grid grid-cols-3 gap-2">
          {BEES_FOR_SALE.map((bee, i) => {
            const owned = state.beePurchases.some((p) => p.beeId === bee.id);
            return (
              <div key={bee.id} className="overflow-hidden rounded-3xl border border-border bg-card">
                <img
                  src={BEE_IMGS[i % BEE_IMGS.length]}
                  alt={bee.name}
                  className="aspect-square w-full object-cover"
                />
                <div className="p-3">
                  <p className="font-display text-base leading-none">{bee.name}</p>
                  <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#ffc700]">{bee.rarity}</p>
                  <p className="font-display mt-2 text-lg text-[#ffc700]">{bee.priceTon} TON</p>
                  <BigButton
                    variant="ghost"
                    className="mt-2 py-2 text-xs"
                    disabled={busyAll || owned}
                    onClick={() => void checkout(`bee:${bee.id}`, bee.name)}
                  >
                    {owned ? "Owned ✓" : "Adopt"}
                  </BigButton>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

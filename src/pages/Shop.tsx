import { Flower, Hexagon, Zap } from "lucide-react";
import { useHive } from "@/lib/state";
import { SHOP_PRODUCTS, type ProductId } from "@/lib/shop";
import { BEES_FOR_SALE } from "@/lib/economy";
import { HIVE_IMAGES } from "@/lib/hive-images";
import { BigButton, PosterCard } from "@/components/primitives";

const PRODUCT_ICON: Record<ProductId, React.ReactNode> = {
  pack: <Hexagon size={20} className="text-[#ffc700]" />,
  petals: <Flower size={20} className="text-[#ffc700]" />,
  boost: <Zap size={20} className="text-[#ff6b1a]" />,
};

const BEE_IMGS = [HIVE_IMAGES.scoutBee, HIVE_IMAGES.workerBee, HIVE_IMAGES.heroBee, HIVE_IMAGES.queenBee];

export function ShopPage() {
  const { addPetals, addCoins } = useHive();

  const buy = (id: ProductId) => {
    // Demo mode: TON payment is wired through the server once Supabase +
    // the merchant wallet exist (see src/server/shop.server.ts). For now the
    // pack grants instantly so the flow is testable end-to-end.
    const orderId = `demo-${id}-${Date.now()}`;
    if (id === "pack") addPetals(5 + Math.floor(Math.random() * 3) * 5, orderId);
    if (id === "petals") addPetals(5, orderId);
    if (id === "boost") addCoins(0); // boost is applied server-side after payment
    alert(id === "boost" ? "Boost activates after the TON payment is confirmed (server)." : "Petals added (demo mode — real TON checkout comes with the merchant wallet).");
  };

  return (
    <div className="flex flex-col gap-4">
      <section>
        <p className="text-[11px] font-bold uppercase tracking-[0.3em] text-[#ffc700]">HIVE / SHOP</p>
        <h1 className="font-display mt-1 text-4xl leading-none text-[#fff6e0]">STOCK THE HIVE</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Petal packs, forage boosts and collectible bees — paid in TON. The server freezes each order amount.
        </p>
      </section>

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
              onClick={() => buy(p.id)}
              className="mt-1 rounded-full bg-gradient-to-r from-[#ff6b1a] to-[#ffc700] px-4 py-1.5 text-xs font-black uppercase text-black"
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
          {BEES_FOR_SALE.map((bee, i) => (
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
                <BigButton variant="ghost" className="mt-2 py-2 text-xs" onClick={() => alert("Bee purchases open with the TON merchant wallet (server-verified).")}>
                  Adopt
                </BigButton>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

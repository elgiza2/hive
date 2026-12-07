export type ProductId = "pack" | "petals" | "boost";
// Owner-approved TON prices; the server freezes each order amount.
export const SHOP_PRODUCTS = [
  { id: "pack" as const, name: "Mystery pack", detail: "5, 10 or 20 petals", ton: 0.2 },
  { id: "petals" as const, name: "Petal pack", detail: "5 petals", ton: 0.1 },
  { id: "boost" as const, name: "Forage boost", detail: "2× base foraging for 24 hours · daily cap unchanged", ton: 0.5 },
];
/** Mystery pack petal count: 5 (70%), 10 (25%) or 20 (5%). */
export function packPetals(random: number) {
  if (!Number.isFinite(random) || random < 0 || random >= 1) throw new Error("Invalid random value");
  return random < 0.7 ? 5 : random < 0.95 ? 10 : 20;
}

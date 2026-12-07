import { describe, expect, it } from "vitest";
import { packPetals, SHOP_PRODUCTS } from "./shop";

describe("shop", () => {
  it("lists the three TON products", () => {
    expect(SHOP_PRODUCTS.map((p) => p.id)).toEqual(["pack", "petals", "boost"]);
    expect(SHOP_PRODUCTS.find((p) => p.id === "pack")?.ton).toBe(0.2);
    expect(SHOP_PRODUCTS.find((p) => p.id === "petals")?.ton).toBe(0.1);
    expect(SHOP_PRODUCTS.find((p) => p.id === "boost")?.ton).toBe(0.5);
  });

  it("mystery pack grants 5 (70%) / 10 (25%) / 20 (5%) petals", () => {
    expect(packPetals(0)).toBe(5);
    expect(packPetals(0.69)).toBe(5);
    expect(packPetals(0.7)).toBe(10);
    expect(packPetals(0.94)).toBe(10);
    expect(packPetals(0.95)).toBe(20);
    expect(packPetals(0.999)).toBe(20);
  });

  it("rejects out-of-range randoms", () => {
    expect(() => packPetals(1)).toThrow("Invalid random value");
    expect(() => packPetals(Number.NaN)).toThrow("Invalid random value");
  });
});

import { describe, expect, it } from "vitest";

/**
 * Regression test for the blank black page: `@ton/core` touches `Buffer`
 * at module-evaluation time, and browsers have no `Buffer`. The polyfill
 * must define `globalThis.Buffer` before `@ton/core` evaluates.
 * (Do NOT delete the global `Buffer` in this test — the vitest worker
 * itself needs it; the browser-side proof is the headless render test.)
 */
describe("buffer polyfill (blank-page regression)", () => {
  it("defines globalThis.Buffer and lets @ton/core build a cell", async () => {
    await import("./buffer-polyfill");
    expect(globalThis.Buffer).toBeDefined();

    const { beginCell } = await import("@ton/core");
    const boc = beginCell().storeUint(0, 32).storeStringTail("hive").endCell().toBoc().toString("base64");
    expect(typeof boc).toBe("string");
    expect(boc.length).toBeGreaterThan(0);
  });
});

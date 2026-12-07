import { describe, expect, it } from "vitest";
import { Cell } from "@ton/core";
import { commentPayload, isHiveOrderId, tonToNanoString } from "./ton";

describe("ton helpers", () => {
  it("converts TON to integer nanotons", () => {
    expect(tonToNanoString(0.5)).toBe("500000000");
    expect(tonToNanoString(0.1)).toBe("100000000");
    expect(tonToNanoString(0.2)).toBe("200000000");
    expect(tonToNanoString(50)).toBe("50000000000");
  });

  it("encodes a text comment cell that decodes back to the same string", () => {
    const comment = "hive-pack-123-550e8400-e29b-41d4-a716-446655440000";
    const payload = commentPayload(comment);
    const cell = Cell.fromBoc(Buffer.from(payload, "base64"))[0]!;
    const slice = cell.beginParse();
    expect(slice.loadUint(32)).toBe(0);
    expect(slice.loadStringTail()).toBe(comment);
  });

  it("recognises server-issued order ids", () => {
    expect(isHiveOrderId("hive-pack-123-550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isHiveOrderId("hive-bee:bee-3-123-550e8400-e29b-41d4-a716-446655440000")).toBe(true);
    expect(isHiveOrderId("demo-pack-123")).toBe(false);
    expect(isHiveOrderId("hive-pack-123-not-a-uuid")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { referralLink } from "./missions";

describe("referralLink — Mini App startapp deep link", () => {
  it("builds the startapp link with the referral param", () => {
    expect(referralLink(123456789, "hive_nectar_bot")).toBe(
      "https://t.me/hive_nectar_bot?startapp=ref_123456789",
    );
  });

  it("defaults to the hive_nectar_bot username", () => {
    expect(referralLink(42)).toBe("https://t.me/hive_nectar_bot?startapp=ref_42");
  });

  it("links to the app without a referral when there is no user id", () => {
    expect(referralLink(null, "hive_nectar_bot")).toBe("https://t.me/hive_nectar_bot?startapp");
  });
});

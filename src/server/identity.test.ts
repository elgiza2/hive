import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const TEST_TOKEN = "123456:TEST-BOT-TOKEN";

/** Build a Telegram initData string signed with TEST_TOKEN, like Telegram does. */
function signedInitData(userId: number, authDate: number): string {
  const user = JSON.stringify({ id: userId, first_name: "Tester", username: "tester" });
  const fields: [string, string][] = [
    ["auth_date", String(authDate)],
    ["query_id", "test-query"],
    ["user", user],
  ];
  const dataCheckString = fields
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secret = createHmac("sha256", "WebAppData").update(TEST_TOKEN).digest();
  const hash = createHmac("sha256", secret).update(dataCheckString).digest("hex");
  const params = new URLSearchParams([...fields, ["hash", hash] as [string, string]]);
  return params.toString();
}

async function loadIdentity() {
  vi.resetModules();
  process.env["TELEGRAM_BOT_TOKEN"] = TEST_TOKEN;
  const mod = await import("../server/identity.server");
  return mod.telegramIdentity;
}

describe("telegramIdentity", () => {
  beforeEach(() => {
    vi.stubEnv("TELEGRAM_BOT_TOKEN", TEST_TOKEN);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    delete process.env["TELEGRAM_BOT_TOKEN"];
  });

  it("accepts correctly signed initData and returns the user", async () => {
    const telegramIdentity = await loadIdentity();
    const authDate = Math.floor(Date.now() / 1000);
    const user = await telegramIdentity(signedInitData(12345, authDate));
    expect(user.id).toBe(12345);
    expect(user.username).toBe("tester");
  });

  it("rejects a tampered signature", async () => {
    const telegramIdentity = await loadIdentity();
    const authDate = Math.floor(Date.now() / 1000);
    const initData = signedInitData(12345, authDate).replace("12345", "99999");
    await expect(telegramIdentity(initData)).rejects.toThrow("Invalid Telegram signature.");
  });

  it("rejects expired sessions", async () => {
    const telegramIdentity = await loadIdentity();
    const old = Math.floor(Date.now() / 1000) - 90000;
    await expect(telegramIdentity(signedInitData(12345, old))).rejects.toThrow("Telegram session expired.");
  });

  it("fails closed without a bot token", async () => {
    vi.resetModules();
    delete process.env["TELEGRAM_BOT_TOKEN"];
    const mod = await import("../server/identity.server");
    const authDate = Math.floor(Date.now() / 1000);
    await expect(mod.telegramIdentity(signedInitData(12345, authDate))).rejects.toThrow(
      "Telegram bot is not configured",
    );
  });
});

import { describe, expect, it } from "vitest";
import {
  buildStartReply,
  getUpdateChatId,
  HIVE_APP_URL,
  HIVE_HERO_PHOTO_URL,
  isStartCommand,
} from "./telegram-webhook";

describe("buildStartReply", () => {
  it("points at the public hero photo and the live app", () => {
    const payload = buildStartReply(12345);
    expect(payload.chat_id).toBe(12345);
    expect(payload.photo).toBe(HIVE_HERO_PHOTO_URL);
    expect(payload.photo).toBe(`${HIVE_APP_URL}/hero-bee.webp`);
  });

  it("has a short English caption about foraging, petals and jars", () => {
    const payload = buildStartReply(1);
    expect(payload.caption).toContain("HIVE");
    expect(payload.caption).toContain("petal");
    expect(payload.caption).toContain("NECTAR");
    expect(payload.caption.length).toBeLessThan(400);
  });

  it("has one web_app button opening the app", () => {
    const payload = buildStartReply(1);
    const rows = payload.reply_markup.inline_keyboard;
    expect(rows).toHaveLength(1);
    const firstRow = rows[0]!;
    expect(firstRow).toHaveLength(1);
    const button = firstRow[0]!;
    expect(button.text).toContain("Open HIVE");
    expect(button.web_app?.url).toBe(HIVE_APP_URL);
  });
});

describe("isStartCommand", () => {
  it("accepts /start with or without a payload", () => {
    expect(isStartCommand({ message: { text: "/start" } })).toBe(true);
    expect(isStartCommand({ message: { text: "/start ref123" } })).toBe(true);
  });

  it("rejects other commands, plain text and missing messages", () => {
    expect(isStartCommand({ message: { text: "/help" } })).toBe(false);
    expect(isStartCommand({ message: { text: "hello" } })).toBe(false);
    expect(isStartCommand({ message: {} })).toBe(false);
    expect(isStartCommand({})).toBe(false);
  });
});

describe("getUpdateChatId", () => {
  it("returns the message chat id, or null when absent", () => {
    expect(getUpdateChatId({ message: { chat: { id: 777 } } })).toBe(777);
    expect(getUpdateChatId({ message: { chat: {} } })).toBeNull();
    expect(getUpdateChatId({})).toBeNull();
  });
});

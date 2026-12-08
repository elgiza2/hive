/**
 * Telegram webhook payload builders for HIVE (pure — no I/O, no secrets).
 * The /start reply: hero-bee photo + English welcome caption + inline
 * keyboard with a web_app button that opens the Mini App.
 * The bot token is never here; the API layer reads it from server env.
 */

export const HIVE_APP_URL = "https://hive-elgizanewio-8265.vercel.app";
export const HIVE_HERO_PHOTO_URL = `${HIVE_APP_URL}/hero-bee.webp`;

export const HIVE_START_CAPTION =
  "🐝 HIVE — Forage Nectar. Open Honey Jars.\n\n" +
  "Your bees are waiting. Forage daily, claim a free petal every day, " +
  "and crack honey jars for NECTAR.\n\n" +
  "👇 Tap below to open your hive.";

export interface TelegramInlineKeyboardButton {
  text: string;
  web_app?: { url: string };
}

export interface TelegramSendPhotoPayload {
  chat_id: number;
  photo: string;
  caption: string;
  reply_markup: { inline_keyboard: TelegramInlineKeyboardButton[][] };
}

/** The /start reply payload for a chat. Pure — safe to unit test. */
export function buildStartReply(chatId: number): TelegramSendPhotoPayload {
  return {
    chat_id: chatId,
    photo: HIVE_HERO_PHOTO_URL,
    caption: HIVE_START_CAPTION,
    reply_markup: {
      inline_keyboard: [
        [{ text: "🐝 Open HIVE", web_app: { url: HIVE_APP_URL } }],
      ],
    },
  };
}

export interface TelegramUpdate {
  message?: {
    chat?: { id?: unknown };
    text?: unknown;
  };
}

/** True when the update is a /start message (with or without a payload). */
export function isStartCommand(update: TelegramUpdate): boolean {
  const text = update.message?.text;
  if (typeof text !== "string") return false;
  const command = text.trim().split(/\s+/)[0];
  return command === "/start";
}

/** Chat id of the update's message, or null when there is none. */
export function getUpdateChatId(update: TelegramUpdate): number | null {
  const id = update.message?.chat?.id;
  return typeof id === "number" ? id : null;
}

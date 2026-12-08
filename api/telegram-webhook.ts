/**
 * POST /api/telegram-webhook — Telegram Bot API webhook for @hive_nectar_bot.
 * Handles message /start (only /start for now) by replying with the hero-bee
 * photo, an English welcome caption, and a web_app "Open HIVE" button.
 * Every other update is acknowledged with 200 and ignored.
 *
 * The bot token is read from server env (TELEGRAM_BOT_TOKEN) at runtime
 * only — never hardcoded. Without it the endpoint fails closed (503) and
 * never crashes (no 500s): Telegram retries, nothing is sent.
 * GET returns a short status so the endpoint can be health-checked.
 */
import type { VercelRequest, VercelResponse } from "@vercel/node";
import {
  buildStartReply,
  getUpdateChatId,
  isStartCommand,
  type TelegramUpdate,
} from "../src/lib/telegram-webhook.js";

const BOT_NOT_CONFIGURED = "Telegram bot is not configured on the server.";

async function readUpdate(req: VercelRequest): Promise<TelegramUpdate> {
  const raw = (req as unknown as { body?: unknown }).body;
  if (raw != null) {
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw) as TelegramUpdate;
      } catch {
        throw new Error("Invalid request body.");
      }
    }
    if (typeof raw === "object") return raw as TelegramUpdate;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string));
  }
  const text = Buffer.concat(chunks).toString("utf8");
  if (!text) return {};
  try {
    return JSON.parse(text) as TelegramUpdate;
  } catch {
    throw new Error("Invalid request body.");
  }
}

async function sendStartPhoto(token: string, chatId: number): Promise<boolean> {
  const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildStartReply(chatId)),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    console.error(`[hive-webhook] sendPhoto failed (${res.status}): ${detail}`);
    return false;
  }
  return true;
}

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  const botConfigured = Boolean(process.env["TELEGRAM_BOT_TOKEN"]);

  try {
    if (req.method === "GET") {
      res.status(200).json({ ok: true, service: "hive-telegram-webhook", botConfigured });
      return;
    }
    if (req.method !== "POST") {
      res.status(405).json({ ok: false, error: "Method not allowed." });
      return;
    }

    const token = process.env["TELEGRAM_BOT_TOKEN"];
    if (!token) {
      console.error("[hive-webhook] TELEGRAM_BOT_TOKEN is not configured.");
      res.status(503).json({ ok: false, error: BOT_NOT_CONFIGURED });
      return;
    }

    const update = await readUpdate(req);
    if (!isStartCommand(update)) {
      res.status(200).json({ ok: true, handled: "ignored" });
      return;
    }
    const chatId = getUpdateChatId(update);
    if (chatId === null) {
      res.status(200).json({ ok: true, handled: "ignored" });
      return;
    }
    const sent = await sendStartPhoto(token, chatId);
    res.status(200).json({ ok: true, handled: "start", sent });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Something went wrong.";
    console.error(`[hive-webhook] ${message}`);
    res.status(400).json({ ok: false, error: message });
  }
}

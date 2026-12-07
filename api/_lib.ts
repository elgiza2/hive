/**
 * Shared helpers for the HIVE Vercel Serverless Functions (api/*.ts).
 * These are thin HTTP adapters over the existing src/server/*.ts modules —
 * the backend logic (identity, rolls, grants) lives there, not here.
 * Nothing in this layer ever trusts the client: every balance change goes
 * through signed Telegram initData and the server functions.
 */
import type { VercelRequest, VercelResponse } from "@vercel/node";

export type ApiBody = Record<string, unknown>;

async function readJsonBody(req: VercelRequest): Promise<ApiBody> {
  const raw = (req as unknown as { body?: unknown }).body;
  if (raw != null) {
    if (typeof raw === "string") {
      try {
        return JSON.parse(raw) as ApiBody;
      } catch {
        throw new Error("Invalid request body.");
      }
    }
    if (typeof raw === "object") return raw as ApiBody;
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string));
  const text = Buffer.concat(chunks).toString("utf8");
  if (!text) return {};
  try {
    return JSON.parse(text) as ApiBody;
  } catch {
    throw new Error("Invalid request body.");
  }
}

export function requireInitData(body: ApiBody): string {
  const initData = body["initData"];
  if (typeof initData !== "string" || !initData) {
    throw new Error("Open HIVE inside Telegram to use your real hive.");
  }
  return initData;
}

function errorStatus(message: string): number {
  if (/not configured|temporarily unavailable|rate-limited/i.test(message)) return 503;
  if (/expired|Invalid Telegram|Missing Telegram/i.test(message)) return 401;
  return 400;
}

/** Wrap a POST handler: parse the body, run it, answer JSON, fail closed on any error. */
export function hiveHandler(
  fn: (body: ApiBody) => Promise<unknown>,
): (req: VercelRequest, res: VercelResponse) => Promise<void> {
  return async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.method !== "POST") {
        res.status(405).json({ ok: false, error: "Method not allowed." });
        return;
      }
      const body = await readJsonBody(req);
      const data = await fn(body);
      res.status(200).json({ ok: true, ...(data as Record<string, unknown>) });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong.";
      res.status(errorStatus(message)).json({ ok: false, error: message });
    }
  };
}

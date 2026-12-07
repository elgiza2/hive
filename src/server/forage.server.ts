/**
 * Server-only foraging sessions. Mirrors the honey-jar server pattern:
 * the client never starts or claims a session on its own — the server
 * applies the pure economy transitions inside saveWithRetry.
 */
import { saveWithRetry, telegramIdentity } from "./identity.server.js";
import { claimSession, startSession } from "../lib/economy.js";

export async function startForageServer(initData: string) {
  const user = await telegramIdentity(initData);
  return saveWithRetry(user.id, (state) => startSession(state));
}

export async function claimForageServer(initData: string) {
  const user = await telegramIdentity(initData);
  return saveWithRetry(user.id, (state) => {
    const next = claimSession(state);
    if (next === state) throw new Error("No finished foraging session to claim yet.");
    return next;
  });
}

/**
 * Browser polyfill for Node's `Buffer` global.
 *
 * `@ton/core` touches `Buffer` at module-evaluation time
 * (`BitString.EMPTY = new BitString(Buffer.alloc(0), 0, 0)`), and browsers
 * have no `Buffer` — so without this the whole client bundle throws
 * `ReferenceError: Buffer is not defined` before React mounts and the app
 * renders a blank black page.
 *
 * This module must be imported FIRST in `src/main.tsx`, before any other
 * app module, so `globalThis.Buffer` exists before `@ton/core` evaluates.
 * It uses the normal `buffer` package import (resolved by Vite) — never a
 * relative `node_modules/...` path. Import it via the `@/` alias WITHOUT
 * a `.ts` extension: an explicit `./lib/buffer-polyfill.ts` import is
 * silently dropped from the Rolldown bundle (verified Dec 8, 2026).
 */
import { Buffer } from "buffer";

if (typeof globalThis.Buffer === "undefined") {
  (globalThis as unknown as { Buffer: typeof Buffer }).Buffer = Buffer;
}

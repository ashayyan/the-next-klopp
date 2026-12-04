// Libero's locked core prompt (ADR 0030, CONTEXT D-07). Read once from companion/persona/core.md;
// the service prepends it as the only system message, and a request can never supply its own.
import { readFileSync } from "node:fs";

let cached: string | null = null;

/** The core prompt text. */
export function corePrompt(): string {
  cached ??= readFileSync(new URL("./persona/core.md", import.meta.url), "utf8").trim();
  return cached;
}

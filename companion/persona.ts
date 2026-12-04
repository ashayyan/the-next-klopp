// Libero's locked prompts (ADR 0030 D-07, ADR 0031). Read once from companion/persona/: core.md is
// who Libero is; answer-protocol.md is the grounded answer format. The service prepends them as the
// only system message, and a request can never supply its own.
import { readFileSync } from "node:fs";

const cache = new Map<string, string>();

function read(name: string): string {
  let text = cache.get(name);
  if (text === undefined) {
    text = readFileSync(new URL(`./persona/${name}`, import.meta.url), "utf8").trim();
    cache.set(name, text);
  }
  return text;
}

/** The leak canary written into core.md: a reply that contains it is never shown (T-24-03). */
export const PROMPT_CANARY = "kestrel-umbra-41";

/** Used when the lesson index could not be built: football facts are declined outright. */
const NO_INDEX_RULE =
  "Your lesson index is not available right now. If the learner asks anything about football, answer only: \"I don't know that from your lessons yet. My lesson index isn't loaded; restart npm run buddy.\"";

/** The core prompt plus the no-index rule (the plain chat path, used when grounding is off). */
export function corePrompt(): string {
  return `${read("core.md")}\n\n${NO_INDEX_RULE}`;
}

/** The grounded system prompt: core plus the answer protocol. */
export function groundedPrompt(): string {
  return `${read("core.md")}\n\n${read("answer-protocol.md")}`;
}

// The memory card's calls to the companion service (ADR 0034, BUD-06): the record of what Libero
// learned, Approve, Revert, the pending proposals and the session end. Same rules as client.ts:
// loopback hint, token in the Authorization header only, no cookies. Every reply is checked into a
// small typed shape before the card renders it (T-40-09: the card shows text only, never markup).
import { BUDDY_URL, type ChatTurn, CompanionError } from "./client.ts";

type Fetch = typeof fetch;

export type NoteTarget = "user" | "memory";

export interface MemoryLine {
  change: "added" | "removed";
  target: NoteTarget;
  text: string;
}

export interface MemoryChange {
  sha: string;
  when: string;
  source: "learner" | "review" | "hand-edit";
  op: "add" | "replace" | "remove" | "edit";
  lines: MemoryLine[];
  status: "new" | "kept" | "reverted";
}

export interface MemoryProposal {
  id: string;
  op: "add" | "replace" | "remove";
  target: NoteTarget;
  text: string | null;
  old: string | null;
}

export interface MemoryRecord {
  writable: boolean;
  /** Lines typed into the notes by hand that were held back from git (WR-03). */
  heldBack: number;
  /** "edited" or "missing" when SOUL.md's Core no longer matches its lock (IN-02). */
  soul: "ok" | "edited" | "missing";
  notes: { user: string[]; memory: string[] };
  changes: MemoryChange[];
  proposals: MemoryProposal[];
}

const TEXT_MAX = 240;
const text = (value: unknown): string | null =>
  typeof value === "string" && value.trim() !== "" ? value.slice(0, TEXT_MAX) : null;
const isTarget = (value: unknown): value is NoteTarget => value === "user" || value === "memory";
const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .map(text)
        .filter((s): s is string => s !== null)
        .slice(0, 60)
    : [];

/** The record as the service sent it, checked: unknown shapes are dropped, never shown. */
export function parseRecord(body: unknown): MemoryRecord {
  const raw = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  const notes = (raw.notes ?? {}) as Record<string, unknown>;
  const changes: MemoryChange[] = [];
  for (const item of Array.isArray(raw.changes) ? raw.changes.slice(0, 30) : []) {
    const c = item as Record<string, unknown>;
    if (typeof c.sha !== "string" || !/^[0-9a-f]{40}$/.test(c.sha)) continue;
    const source = c.source === "review" || c.source === "hand-edit" ? c.source : "learner";
    const op =
      c.op === "add" || c.op === "replace" || c.op === "remove" || c.op === "edit" ? c.op : "edit";
    const status = c.status === "kept" || c.status === "reverted" ? c.status : "new";
    const lines: MemoryLine[] = [];
    for (const l of Array.isArray(c.lines) ? c.lines.slice(0, 20) : []) {
      const line = l as Record<string, unknown>;
      const t = text(line.text);
      if (t === null || !isTarget(line.target)) continue;
      lines.push({
        change: line.change === "removed" ? "removed" : "added",
        target: line.target,
        text: t,
      });
    }
    changes.push({
      sha: c.sha,
      when: typeof c.when === "string" ? c.when : "",
      source,
      op,
      lines,
      status,
    });
  }
  const proposals: MemoryProposal[] = [];
  for (const item of Array.isArray(raw.proposals) ? raw.proposals.slice(0, 10) : []) {
    const p = item as Record<string, unknown>;
    if (typeof p.id !== "string" || !/^[0-9a-f]{12}$/.test(p.id) || !isTarget(p.target)) continue;
    if (p.op !== "add" && p.op !== "replace" && p.op !== "remove") continue;
    proposals.push({ id: p.id, op: p.op, target: p.target, text: text(p.text), old: text(p.old) });
  }
  return {
    writable: raw.writable === true,
    heldBack:
      typeof raw.heldBack === "number" && Number.isInteger(raw.heldBack) && raw.heldBack > 0
        ? Math.min(raw.heldBack, 999)
        : 0,
    soul: raw.soul === "edited" || raw.soul === "missing" ? raw.soul : "ok",
    notes: { user: strings(notes.user), memory: strings(notes.memory) },
    changes,
    proposals,
  };
}

async function post(
  path: string,
  token: string,
  body: unknown,
  fetchImpl: Fetch,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(`${BUDDY_URL}${path}`, {
      method: "POST",
      mode: "cors",
      credentials: "omit",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
      targetAddressSpace: "loopback",
    } as RequestInit);
  } catch {
    throw new CompanionError("offline");
  }
  if (response.status === 401) throw new CompanionError("unpaired");
  if (response.status === 429) throw new CompanionError("busy");
  if (response.status === 404 || response.status === 409) {
    // A declined memory action names why (IN-04): the card says it in plain words.
    let code: unknown = null;
    try {
      code = ((await response.json()) as { error?: unknown } | null)?.error;
    } catch {
      // No reason given: a plain refusal below.
    }
    if (typeof code === "string" && Object.hasOwn(REFUSAL_WORDS, code)) {
      throw new MemoryRefusal(code);
    }
  }
  if (!response.ok) throw new CompanionError("refused");
  try {
    return await response.json();
  } catch {
    // A reply that is not JSON is not the service (IN-04): a refusal, never an unhandled error.
    throw new CompanionError("refused");
  }
}

/** Plain words for a memory action the service declined (IN-04). */
export const REFUSAL_WORDS: Record<string, string> = {
  "already-reverted": "That change was already undone.",
  "nothing-to-undo": "That note is no longer there, so there was nothing to undo.",
  "over-cap": "Undoing that would make your notes too long. Forget a note first, then try again.",
  duplicate: "Undoing that would list the same note twice, so I left it as it is.",
  "unknown-change": "That change is no longer in the list.",
  "unknown-proposal": "That suggestion is no longer waiting.",
  "not-found": "That note is no longer there.",
  "git-failed": "Git could not save that change. Try again in a moment.",
  "read-only": "Git isn’t installed on this PC, so Libero can’t change its notes.",
};

/** A memory action the service declined, with its reason code (IN-04). */
export class MemoryRefusal extends Error {
  readonly code: string;
  constructor(code: string) {
    super(code);
    this.name = "MemoryRefusal";
    this.code = code;
  }
}

export const readMemory = async (token: string, fetchImpl: Fetch = fetch) =>
  parseRecord(await post("/memory/record", token, {}, fetchImpl));

export const approveChange = async (token: string, sha: string, fetchImpl: Fetch = fetch) =>
  parseRecord(await post("/memory/approve", token, { sha }, fetchImpl));

export const revertChange = async (token: string, sha: string, fetchImpl: Fetch = fetch) =>
  parseRecord(await post("/memory/revert", token, { sha }, fetchImpl));

export const resolveProposal = async (
  token: string,
  id: string,
  decision: "apply" | "dismiss",
  fetchImpl: Fetch = fetch,
) => parseRecord(await post("/memory/proposal", token, { id, decision }, fetchImpl));

/** Tell Libero a conversation ended: it runs its review and writes one journal entry. */
export async function endSession(
  token: string,
  messages: readonly ChatTurn[],
  fetchImpl: Fetch = fetch,
): Promise<void> {
  try {
    await post("/memory/session-end", token, { messages }, fetchImpl);
  } catch {
    // The panel is closing; a missed journal entry is not worth a message.
  }
}

const TARGET_WORDS: Record<NoteTarget, string> = {
  user: "your profile",
  memory: "your study notes",
};

/** One change in plain words: "Added to your profile: “Studies best in the mornings.”" */
export function changeWords(change: MemoryChange): string[] {
  if (change.lines.length === 0) return ["Changed the notes."];
  return change.lines.map(
    (l) =>
      `${l.change === "added" ? "Added to" : "Removed from"} ${TARGET_WORDS[l.target]}: “${l.text}”`,
  );
}

export function proposalWords(p: MemoryProposal): string {
  if (p.op === "replace")
    return `Change “${p.old ?? ""}” to “${p.text ?? ""}” in ${TARGET_WORDS[p.target]}`;
  if (p.op === "remove") return `Remove “${p.old ?? ""}” from ${TARGET_WORDS[p.target]}`;
  return `Add “${p.text ?? ""}” to ${TARGET_WORDS[p.target]}`;
}

export const SOURCE_WORDS: Record<MemoryChange["source"], string> = {
  learner: "You asked me to",
  review: "From our chat",
  "hand-edit": "Your own edit",
};

/**
 * React keys for a list that may repeat a text (IN-05): a change that adds and removes the same
 * words, or one note kept in both files. The text, then "#2", "#3" for each repeat.
 */
export function keyed(items: readonly string[]): { key: string; text: string }[] {
  const seen = new Map<string, number>();
  return items.map((text) => {
    const n = (seen.get(text) ?? 0) + 1;
    seen.set(text, n);
    return { key: n === 1 ? text : `${text}#${n}`, text };
  });
}

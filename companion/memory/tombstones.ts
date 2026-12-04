// Tombstones for forgotten notes (Phase 40 review CR-02; CONTEXT D-04: "Forget this" and Revert must
// stick). When the learner forgets a note, reverts the change that added it, approves its removal or
// deletes its line by hand, the note's fingerprint is kept in forgotten.json (git-ignored). The
// background review then never re-learns it: a learner turn that carries the forgotten note is left
// out of the review, and a proposed note that matches one is refused. A later explicit "Remember
// that …" from the learner lifts the tombstone.
//
// A tombstone holds hashes only, never the note: the hash of its normalised text and one hash per
// content stem, so matching works (same text, or most stems shared) without the forgotten words
// being written down again (WR-03). Pure functions; the store reads and writes the file.
import { createHash } from "node:crypto";
import { coverage, normalise, stems } from "./notes.ts";

export interface Tombstone {
  /** Hash of the note's normalised text. */
  h: string;
  /** One hash per content stem of the note, in order. */
  s: string[];
  /** When it was forgotten (ISO). */
  at: string;
}

/** Tombstones kept at most; the oldest drop off. */
export const TOMBSTONE_LIMIT = 300;
/** Share of a forgotten note's stems a turn, evidence or note must carry to count as the same. */
export const TOMBSTONE_SHARE = 0.8;

const digest = (kind: string, text: string) =>
  createHash("sha256").update(`${kind}:${text}`, "utf8").digest("hex").slice(0, 16);

const hashStems = (text: string) => stems(text).map((s) => digest("stem", s));

export function tombstone(note: string, at: Date): Tombstone {
  return { h: digest("note", normalise(note)), s: hashStems(note), at: at.toISOString() };
}

/** True when `note` says what a forgotten note said (same text, or 80 % shared stems both ways). */
export function matchesNote(t: Tombstone, note: string): boolean {
  if (t.h === digest("note", normalise(note))) return true;
  const s = hashStems(note);
  return (
    t.s.length > 0 &&
    s.length > 0 &&
    coverage(t.s, s) >= TOMBSTONE_SHARE &&
    coverage(s, t.s) >= TOMBSTONE_SHARE
  );
}

/**
 * True when `text` (a learner turn or a review's evidence quote) carries a forgotten note: it holds
 * at least 80 % of the note's stems. "I study best in the mornings and I get bored by long text"
 * carries "Studies best in the mornings."; "Actually I study best at night now" does not.
 */
export function carriedBy(t: Tombstone, text: string): boolean {
  return t.s.length > 0 && coverage(t.s, hashStems(text)) >= TOMBSTONE_SHARE;
}

/** The tombstones in a parsed forgotten.json; anything else is dropped. */
export function parseTombstones(value: unknown): Tombstone[] {
  const items = (value as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return [];
  return items.filter(
    (t): t is Tombstone =>
      typeof t === "object" &&
      t !== null &&
      typeof (t as Tombstone).h === "string" &&
      /^[0-9a-f]{16}$/.test((t as Tombstone).h) &&
      Array.isArray((t as Tombstone).s) &&
      (t as Tombstone).s.every((s) => typeof s === "string" && /^[0-9a-f]{16}$/.test(s)) &&
      typeof (t as Tombstone).at === "string",
  );
}

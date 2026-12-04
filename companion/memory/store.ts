// The memory files (ADR 0034, CONTEXT D-01, D-02, D-04). The folder is the truth:
//   SOUL.md          ## Core (locked: only the learner edits it) and ## Style
//   soul.lock        sha256 of the Core section, to tell a hand edit from anything else
//   USER.md          what Libero learned about the learner, cap 1,400 characters
//   MEMORY.md        longer-lived study notes, cap 2,200 characters
//   journal/<date>.md  append-only session notes
//   review.json      commits the learner approved (git-ignored)
//   proposals/       writes waiting for the learner (git-ignored)
//   forgotten.json   fingerprints of notes the learner forgot or reverted (git-ignored, CR-02)
// Every applied write is one git commit with a plain one-line subject and Libero-* trailers, so the
// panel can list it in plain words and revert it. Without git, memory is read-only: nothing is
// written that the learner could not review and undo.
// File names never come from a request: a target is "user" or "memory", the journal name comes from
// the clock, and every path is checked to stay inside the folder and not to be a link (T-40-05).
import { createHash, randomBytes } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { Git, oneLine, SHA } from "./git.ts";
import {
  isTarget,
  notesSize,
  parseNotes,
  renderNotes,
  sameNote,
  TARGETS,
  type Target,
} from "./notes.ts";
import { NOTE_MAX, type ScanReason, scanNote } from "./scan.ts";
import {
  carriedBy,
  matchesNote,
  parseTombstones,
  TOMBSTONE_LIMIT,
  type Tombstone,
  tombstone,
} from "./tombstones.ts";

export const SOUL_FILE = "SOUL.md";
export const SOUL_LOCK = "soul.lock";
export const REVIEW_FILE = "review.json";
export const PROPOSALS_FILE = join("proposals", "memory.json");
export const FORGOTTEN_FILE = "forgotten.json";
export const HELD_BACK_FILE = "held-back.md";
/** Entries the memory folder's .gitignore must hold, on top of the ones home.ts writes. */
const IGNORED = ["review.json", "proposals/", "forgotten.json", "held-back.md"];

/** Reasons that keep any hand-typed line, note or not, out of git (WR-03). */
const UNSAFE_ANYWHERE: ReadonlySet<ScanReason> = new Set([
  "secret",
  "link",
  "path",
  "encoded-blob",
  "hidden-characters",
  "mixed-script",
  "control-characters",
  "tool-call",
]);

/**
 * True when a hand-typed line may be committed (WR-03): it must not look like a secret, a link, a
 * path, encoded text or code, and a note line (`- …`) must not read as an instruction either. A
 * line that is only too long, a football fact or markup is committed as typed (promptNotes never
 * sends it to the model). A long line is scanned in overlapping slices, so a secret past the
 * scanner's length limit is still found.
 */
function lineSafe(line: string, secrets: readonly string[]): boolean {
  const bullet = /^\s*[-*]\s+(.+?)\s*$/.exec(line);
  const text = bullet?.[1] ?? line.replace(/^\s*#+\s*/, "");
  const unsafe = (slice: string) => {
    const scanned = scanNote(slice, secrets);
    if (scanned.ok) return false;
    return (
      UNSAFE_ANYWHERE.has(scanned.reason) || (bullet !== null && scanned.reason === "instruction")
    );
  };
  if (text.length <= NOTE_MAX) return !unsafe(text);
  for (let i = 0; i < text.length; i += 150) {
    if (unsafe(text.slice(i, i + NOTE_MAX))) return false;
  }
  return true;
}
/** How many memory commits the record lists. */
export const RECORD_LIMIT = 30;
/** Pending proposals kept at most; older ones drop off. */
export const PROPOSAL_LIMIT = 10;

const SOUL_TEXT = `# SOUL

Who Libero is. Libero reads this file; it never writes it.

## Core

This section is locked. Only you edit it, by hand; Libero checks it has not changed in any other way.

- Honest: never invent football facts, numbers, quotes, names, results or sources.
- Cite or decline: football facts come only from your lessons, with a link to where they are taught.
- No guilt: never mention streaks, missed days, being behind or catching up. A short session is a full session.
- Memory holds facts about you, never football facts.

## Style

How Libero talks. Changes here come only as proposals you approve.

- Calm, curious, dry. One to three sentences unless you ask for more.
- Plain English. No emoji, no exclamation marks, no hype.
`;

export type Op = "add" | "replace" | "remove";
export type Source = "learner" | "review" | "hand-edit";

export interface Write {
  op: Op;
  target: Target;
  /** The new note (add, replace). */
  text?: string;
  /** The note to change or remove (replace, remove), as it is in the file. */
  old?: string;
}

export type WriteRefusal =
  | ScanReason
  | "read-only"
  | "duplicate"
  | "over-cap"
  | "not-found"
  | "bad-write"
  | "git-failed";

export type WriteResult =
  | { ok: true; sha: string; text: string; removed?: string }
  | { ok: false; reason: WriteRefusal };

export interface Change {
  sha: string;
  when: string;
  source: Source;
  op: Op | "edit";
  /** The diff in plain words: lines added to and removed from a file. */
  lines: { change: "added" | "removed"; target: Target; text: string }[];
  status: "new" | "kept" | "reverted";
}

export interface Proposal {
  id: string;
  op: Op;
  target: Target;
  text?: string;
  old?: string;
  created: string;
}

export interface MemoryStoreOptions {
  /** Exact strings never stored (the pairing token). */
  secrets?: readonly string[];
  gitBinary?: string;
  now?: () => Date;
}

/** True when `child` is inside `parent` (both resolved). */
function inside(child: string, parent: string): boolean {
  const rel = relative(parent, child);
  return rel !== "" && !rel.startsWith("..") && !/^[a-zA-Z]:/.test(rel);
}

const sha256 = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

/** The text of the `## Core` section of SOUL.md (heading to the next `## `), or "" without one. */
export function soulCore(text: string): string {
  const match = /^## Core[ \t]*\r?\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(text);
  return (match?.[1] ?? "").replace(/\r\n/g, "\n").trim();
}

export class MemoryStore {
  readonly dir: string;
  readonly git: Git;
  readonly writable: boolean;
  /** "ok", or "edited" when the Core no longer matches soul.lock (a hand edit by the learner). */
  soul: "ok" | "edited" | "missing" = "ok";
  private readonly secrets: readonly string[];
  private readonly now: () => Date;
  private readonly root: string;

  constructor(dir: string, options: MemoryStoreOptions = {}) {
    this.dir = resolve(dir);
    mkdirSync(this.dir, { recursive: true });
    this.root = realpathSync.native(this.dir);
    this.secrets = options.secrets ?? [];
    this.now = options.now ?? (() => new Date());
    this.git = new Git(this.dir, options.gitBinary);
    this.writable = this.git.available() && existsSync(join(this.dir, ".git"));
    this.ensureFiles();
  }

  /** A file of the folder by its fixed name, refused when it escapes the folder or is a link. */
  private path(name: string): string {
    const full = resolve(this.dir, name);
    if (!inside(full, this.dir)) throw new Error("memory: path outside the folder");
    // The nearest existing folder on the way must really be this folder or inside it (no junction
    // or link that leads elsewhere).
    let probe = dirname(full);
    while (!existsSync(probe) && dirname(probe) !== probe) probe = dirname(probe);
    const real = realpathSync.native(probe);
    if (real !== this.root && !inside(real, this.root)) {
      throw new Error("memory: path outside the folder");
    }
    if (existsSync(full) && lstatSync(full).isSymbolicLink()) {
      throw new Error("memory: refusing a linked file");
    }
    return full;
  }

  private read(name: string): string {
    try {
      return readFileSync(this.path(name), "utf8");
    } catch {
      return "";
    }
  }

  private write(name: string, text: string): void {
    const full = this.path(name);
    mkdirSync(dirname(full), { recursive: true });
    writeFileSync(full, text, "utf8");
  }

  private ensureIgnore(): void {
    const name = ".gitignore";
    const text = this.read(name);
    const lines = new Set(text.split(/\r?\n/).map((l) => l.trim()));
    const missing = IGNORED.filter((entry) => !lines.has(entry));
    if (missing.length === 0) return;
    appendFileSync(
      this.path(name),
      `${text.endsWith("\n") || text === "" ? "" : "\n"}${missing.join("\n")}\n`,
    );
  }

  /** Create the files that are missing, check the soul lock, and commit any hand edits. */
  private ensureFiles(): void {
    const created: string[] = [];
    this.ensureIgnore();
    if (!existsSync(this.path(SOUL_FILE))) {
      this.write(SOUL_FILE, SOUL_TEXT);
      created.push(SOUL_FILE);
    }
    const soulText = this.read(SOUL_FILE);
    const core = soulCore(soulText);
    if (!existsSync(this.path(SOUL_LOCK))) {
      // A lock the folder's history already has is put back, never re-blessed from the current
      // (maybe edited) Core (IN-02).
      const kept = this.writable ? this.git.run(["show", `HEAD:${SOUL_LOCK}`]) : null;
      if (kept?.ok && /^[0-9a-f]{64}\s*$/.test(kept.stdout)) {
        this.write(SOUL_LOCK, kept.stdout);
      } else {
        this.write(SOUL_LOCK, `${sha256(core)}\n`);
        created.push(SOUL_LOCK);
      }
    }
    for (const target of ["user", "memory"] as const) {
      const file = TARGETS[target].file;
      if (!existsSync(this.path(file))) {
        this.write(file, renderNotes(target, []));
        created.push(file);
      }
    }
    if (core === "") this.soul = "missing";
    else if (this.read(SOUL_LOCK).trim() !== sha256(core)) this.soul = "edited";
    // A second "## Core" heading lower down is outside the hashed section: treat it as an edit.
    else if ((soulText.match(/^## Core[ \t]*$/gm) ?? []).length > 1) this.soul = "edited";
    if (!this.writable) return;
    if (created.length > 0 || this.git.head() === null) {
      this.git.commit(
        [".gitignore", SOUL_FILE, SOUL_LOCK, TARGETS.user.file, TARGETS.memory.file],
        "libero: start the memory files",
        ["Libero-Memory: start"],
      );
    }
    this.commitHandEdits();
  }

  /**
   * Lines the learner changed by hand in USER.md or MEMORY.md become one commit of their own, so a
   * later revert never trips over them and the card can show them as the learner's edit.
   */
  private commitHandEdits(): void {
    if (!this.writable) return;
    const files = [TARGETS.user.file, TARGETS.memory.file];
    const status = this.git.run(["status", "--porcelain", "--", ...files]);
    if (status.ok && status.stdout.trim() !== "") {
      this.holdBackUnsafeLines();
      const sha = this.git.commit(files, "learner: edited the notes by hand", [
        "Libero-Memory: edit",
        "Libero-Source: hand-edit",
      ]);
      // A line the learner deleted by hand is forgotten like "Forget this" (CR-02).
      if (sha !== null) {
        const now = [...this.notes("user"), ...this.notes("memory")];
        this.bury(
          this.diffLines(sha)
            .filter((l) => l.change === "removed" && !now.includes(l.text))
            .map((l) => l.text),
        );
      }
    }
  }

  /**
   * Before a hand edit is committed (WR-03): every line typed into USER.md or MEMORY.md since the
   * last commit is scanned. A note line that fails the scanner, or any other line that looks like a
   * secret, link, path or encoded text, is moved out of the file into held-back.md (git-ignored, never
   * committed, never read into a prompt), so a pasted password never enters the folder's history.
   * The card says how many lines are held back.
   */
  private holdBackUnsafeLines(): void {
    const held: string[] = [];
    for (const target of ["user", "memory"] as const) {
      const file = TARGETS[target].file;
      const head = this.git.run(["show", `HEAD:${file}`]);
      const committed = new Set(head.ok ? head.stdout.split(/\r?\n/) : []);
      const lines = this.read(file).split(/\r?\n/);
      const kept = lines.filter((line) => {
        if (line.trim() === "" || committed.has(line) || lineSafe(line, this.secrets)) return true;
        held.push(line);
        return false;
      });
      if (kept.length !== lines.length) this.write(file, kept.join("\n"));
    }
    if (held.length === 0) return;
    const name = HELD_BACK_FILE;
    const text = this.read(name);
    const head =
      text === ""
        ? "# Held back\n\nLines typed into your notes that Libero did not commit or read, because they looked like a password, a link, a path, encoded text, code or an instruction. Delete this file when you have dealt with them.\n\n"
        : "";
    appendFileSync(this.path(name), `${head}${held.join("\n")}\n`, "utf8");
  }

  /** How many lines are held back from a hand edit (WR-03). */
  heldBack(): number {
    return this.read(HELD_BACK_FILE)
      .split(/\r?\n/)
      .filter((l) => l.trim() !== "" && l !== "# Held back" && !l.startsWith("Lines typed into"))
      .length;
  }

  /** The fingerprints of forgotten notes (CR-02). */
  tombstones(): Tombstone[] {
    try {
      return parseTombstones(JSON.parse(this.read(FORGOTTEN_FILE)));
    } catch {
      return [];
    }
  }

  private saveTombstones(items: readonly Tombstone[]): void {
    this.write(
      FORGOTTEN_FILE,
      `${JSON.stringify({ items: items.slice(-TOMBSTONE_LIMIT) }, null, 2)}\n`,
    );
  }

  /** Remember that the learner forgot these notes, so no review learns them again. */
  bury(notes: readonly string[]): void {
    const fresh = notes.filter((n) => n.trim() !== "");
    if (fresh.length === 0) return;
    const items = this.tombstones();
    for (const note of fresh) {
      if (!items.some((t) => matchesNote(t, note))) items.push(tombstone(note, this.now()));
    }
    this.saveTombstones(items);
  }

  /** The learner asked to keep this note again: lift every tombstone it matches. */
  unbury(note: string): void {
    const items = this.tombstones();
    const kept = items.filter((t) => !matchesNote(t, note) && !carriedBy(t, note));
    if (kept.length !== items.length) this.saveTombstones(kept);
  }

  /** True when `note` is one the learner forgot. */
  forgotten(note: string): boolean {
    return this.tombstones().some((t) => matchesNote(t, note));
  }

  /** True when `text` (a learner turn, an evidence quote) carries a note the learner forgot. */
  carriesForgotten(text: string): boolean {
    return this.tombstones().some((t) => carriedBy(t, text));
  }

  /** The notes of one file, as written (the card shows them all). */
  notes(target: Target): string[] {
    return parseNotes(this.read(TARGETS[target].file));
  }

  /**
   * The notes safe to quote to the model: each passes the scanner again, so a line pasted into the
   * file by hand or by another program never reaches a prompt unchecked. At most the file's cap in
   * characters is sent, first notes first, however long a hand edit made the file (WR-05).
   */
  promptNotes(target: Target): string[] {
    const cap = TARGETS[target].cap;
    const sent: string[] = [];
    for (const note of this.notes(target)) {
      if (!scanNote(note, this.secrets).ok) continue;
      if (notesSize([...sent, note]) > cap) break;
      sent.push(note);
    }
    return sent;
  }

  /** Validate and apply one write as one commit (D-02). */
  apply(write: Write, source: Source, why = ""): WriteResult {
    if (!this.writable) return { ok: false, reason: "read-only" };
    if (!isTarget(write.target) || !["add", "replace", "remove"].includes(write.op)) {
      return { ok: false, reason: "bad-write" };
    }
    this.commitHandEdits();
    const target = write.target;
    const notes = this.notes(target);
    const next = [...notes];
    let text = "";
    let removed: string | undefined;
    let index = notes.length;
    if (write.op === "add" || write.op === "replace") {
      const scanned = scanNote(write.text ?? "", this.secrets);
      if (!scanned.ok) return { ok: false, reason: scanned.reason };
      text = scanned.text;
    }
    if (write.op === "replace" || write.op === "remove") {
      index = notes.indexOf(write.old ?? "");
      if (index === -1) return { ok: false, reason: "not-found" };
      removed = notes[index];
      next.splice(index, 1);
      if (write.op === "remove") text = removed ?? "";
    }
    if (write.op === "add" || write.op === "replace") {
      const all = [...this.notes("user"), ...this.notes("memory")].filter((n) => n !== removed);
      if (all.some((n) => sameNote(n, text))) return { ok: false, reason: "duplicate" };
      // A changed note keeps its place; a new one goes last.
      next.splice(index, 0, text);
    }
    if (notesSize(next) > TARGETS[target].cap) return { ok: false, reason: "over-cap" };
    const file = TARGETS[target].file;
    this.write(file, renderNotes(target, next));
    const verb = write.op === "add" ? "add" : write.op === "replace" ? "change" : "remove";
    // The subject never quotes the note (WR-03): a forgotten note must not be written again in a
    // removal commit. The card reads the words from the diff.
    const prep = write.op === "add" ? "to" : write.op === "replace" ? "in" : "from";
    const sha = this.git.commit([file], `memory: ${verb} 1 note ${prep} ${file}`, [
      `Libero-Memory: ${write.op}`,
      `Libero-Source: ${source}`,
      ...(why ? [`Libero-Why: ${oneLine(why)}`] : []),
    ]);
    if (sha === null) {
      // Put the file back as it was: an uncommitted write is one the learner cannot review.
      this.write(file, renderNotes(target, notes));
      return { ok: false, reason: "git-failed" };
    }
    // CR-02: a note the learner removed stays forgotten; one the learner asks to keep is not.
    if (source === "learner" && removed !== undefined) this.bury([removed]);
    if (source === "learner" && write.op !== "remove") this.unbury(text);
    return removed === undefined ? { ok: true, sha, text } : { ok: true, sha, text, removed };
  }

  /** The memory commits, newest first, as the card shows them (D-04). */
  record(limit = RECORD_LIMIT): Change[] {
    if (!this.writable) return [];
    const files = [TARGETS.user.file, TARGETS.memory.file];
    const log = this.git.run([
      "log",
      `-n${limit * 2}`,
      // The body only, never the subject: trailers and "This reverts commit" are read there (IN-06).
      "--format=%H%x1f%cI%x1f%b%x1e",
      "--",
      ...files,
    ]);
    if (!log.ok) return [];
    const kept = new Set(this.kept());
    const entries = log.stdout
      .split("\x1e")
      .map((e) => e.trim())
      .filter((e) => e !== "")
      .map((e) => {
        const [sha = "", when = "", body = ""] = e.split("\x1f");
        return { sha, when, body };
      });
    const reverted = new Set<string>();
    for (const e of entries) {
      for (const m of e.body.matchAll(/This reverts commit ([0-9a-f]{40})/g)) {
        if (m[1]) reverted.add(m[1]);
      }
    }
    const changes: Change[] = [];
    for (const e of entries) {
      if (!/^[0-9a-f]{40}$/.test(e.sha)) continue;
      const kind = /^Libero-Memory: (\w[\w-]*)$/m.exec(e.body)?.[1];
      // Reverts and the folder's first commit are not changes of their own.
      if (!kind || kind === "start" || /This reverts commit/.test(e.body)) continue;
      const source = /^Libero-Source: (learner|review|hand-edit)$/m.exec(e.body)?.[1] as
        | Source
        | undefined;
      changes.push({
        sha: e.sha,
        when: e.when,
        source: source ?? "learner",
        op: kind === "add" || kind === "replace" || kind === "remove" ? kind : "edit",
        lines: this.diffLines(e.sha),
        status: reverted.has(e.sha) ? "reverted" : kept.has(e.sha) ? "kept" : "new",
      });
      if (changes.length >= limit) break;
    }
    return changes;
  }

  /** The note lines a commit added and removed, from its diff. */
  private diffLines(sha: string): Change["lines"] {
    const show = this.git.run([
      "show",
      "--no-ext-diff",
      "--no-color",
      "--no-renames",
      "--src-prefix=a/",
      "--dst-prefix=b/",
      "--format=",
      "--unified=0",
      sha,
      "--",
      TARGETS.user.file,
      TARGETS.memory.file,
    ]);
    if (!show.ok) return [];
    const lines: Change["lines"] = [];
    let target: Target | null = null;
    let inHunk = false;
    for (const line of show.stdout.split(/\r?\n/)) {
      if (line.startsWith("diff --git ")) {
        target = line.endsWith(` b/${TARGETS.user.file}`)
          ? "user"
          : line.endsWith(` b/${TARGETS.memory.file}`)
            ? "memory"
            : null;
        inHunk = false;
        continue;
      }
      if (line.startsWith("@@")) {
        inHunk = true;
        continue;
      }
      if (!inHunk || target === null) continue;
      const m = /^([+-])\s*[-*]\s+(.+?)\s*$/.exec(line);
      if (m?.[2]) {
        lines.push({ change: m[1] === "+" ? "added" : "removed", target, text: m[2] });
      }
    }
    return lines;
  }

  /** True when `sha` is a memory change listed in the record (never a commit id from elsewhere). */
  private known(sha: string): Change | null {
    if (!SHA.test(sha)) return null;
    return (
      this.record(RECORD_LIMIT * 2).find((c) => c.sha === sha || c.sha.startsWith(sha)) ?? null
    );
  }

  /**
   * Undo one change (D-04). `git revert` of that commit; when a later change touched the same lines,
   * the revert is aborted and the inverse lines are applied as a commit with the same
   * "This reverts commit" line, so the record reads the same either way.
   */
  revert(sha: string): { ok: true; sha: string } | { ok: false; reason: string } {
    if (!this.writable) return { ok: false, reason: "read-only" };
    const change = this.known(sha);
    if (!change) return { ok: false, reason: "unknown-change" };
    if (change.status === "reverted") return { ok: false, reason: "already-reverted" };
    this.commitHandEdits();
    const full = change.sha;
    // Reverted without committing first, so the caps and dedupe hold for a revert too (WR-05): an
    // old removal must not push a file past its cap or bring back a note that is there again.
    const reverted = this.git.run(["revert", "--no-commit", "--no-edit", full]);
    if (reverted.ok) {
      const refusal = this.revertRefusal(change);
      if (refusal !== null) {
        this.git.run(["revert", "--abort"]);
        return { ok: false, reason: refusal };
      }
      const done = this.git.run(["commit", "-q", "--no-verify", "--no-edit"]);
      const head = done.ok ? this.git.head() : null;
      if (!head) {
        this.git.run(["revert", "--abort"]);
        return { ok: false, reason: "git-failed" };
      }
      this.reverted(change);
      return { ok: true, sha: head };
    }
    this.git.run(["revert", "--abort"]);
    // Fallback: remove the lines the change added and put back the ones it removed. Every file's
    // new notes are worked out and checked first; only then is anything written, and a failed
    // commit puts every written file back, so no half-applied revert is ever left to be recorded
    // later as the learner's own edit (WR-06).
    const planned: { target: Target; notes: string[] }[] = [];
    for (const target of ["user", "memory"] as const) {
      const mine = change.lines.filter((l) => l.target === target);
      if (mine.length === 0) continue;
      let notes = this.notes(target);
      for (const line of mine) {
        if (line.change === "added") {
          const i = notes.indexOf(line.text);
          if (i !== -1) notes = [...notes.slice(0, i), ...notes.slice(i + 1)];
        } else if (!notes.some((n) => sameNote(n, line.text))) {
          notes = [...notes, line.text];
        }
      }
      if (notesSize(notes) > TARGETS[target].cap) return { ok: false, reason: "over-cap" };
      if (notes.join("\n") !== this.notes(target).join("\n")) planned.push({ target, notes });
    }
    // The note was already forgotten or changed again: there is nothing left to undo.
    if (planned.length === 0) return { ok: false, reason: "nothing-to-undo" };
    const before = planned.map((p) => ({
      file: TARGETS[p.target].file,
      text: this.read(TARGETS[p.target].file),
    }));
    for (const p of planned) this.write(TARGETS[p.target].file, renderNotes(p.target, p.notes));
    const head = this.git.commit(
      before.map((b) => b.file),
      "Revert a memory change",
      [`This reverts commit ${full}.`, "Libero-Memory: revert"],
    );
    if (!head) {
      for (const b of before) this.write(b.file, b.text);
      return { ok: false, reason: "git-failed" };
    }
    this.reverted(change);
    return { ok: true, sha: head };
  }

  /** Why the files as a revert left them must not be committed, or null (WR-05). */
  private revertRefusal(change: Change): "over-cap" | "duplicate" | null {
    const all: string[] = [];
    for (const target of ["user", "memory"] as const) {
      const notes = this.notes(target);
      if (notesSize(notes) > TARGETS[target].cap) return "over-cap";
      all.push(...notes);
    }
    for (const line of change.lines) {
      if (line.change !== "removed") continue;
      if (all.filter((n) => n === line.text || sameNote(n, line.text)).length > 1)
        return "duplicate";
    }
    return null;
  }

  /** After a revert: what the change added is forgotten, what it removed is back (CR-02). */
  private reverted(change: Change): void {
    for (const line of change.lines) {
      if (line.change === "removed") this.unbury(line.text);
    }
    this.bury(change.lines.filter((l) => l.change === "added").map((l) => l.text));
  }

  /** The commits the learner approved. */
  kept(): string[] {
    try {
      const parsed = JSON.parse(this.read(REVIEW_FILE)) as { kept?: unknown };
      return Array.isArray(parsed.kept)
        ? parsed.kept.filter((s): s is string => typeof s === "string" && /^[0-9a-f]{40}$/.test(s))
        : [];
    } catch {
      return [];
    }
  }

  /** Mark one change as approved (keep). */
  approve(sha: string): boolean {
    const change = this.known(sha);
    if (!change || change.status === "reverted") return false;
    const kept = new Set(this.kept());
    kept.add(change.sha);
    this.write(REVIEW_FILE, `${JSON.stringify({ kept: [...kept].slice(-200) }, null, 2)}\n`);
    return true;
  }

  /** The pending proposals (replace and remove from the review pass wait for the learner). */
  proposals(): Proposal[] {
    try {
      const parsed = JSON.parse(this.read(PROPOSALS_FILE)) as { items?: unknown };
      if (!Array.isArray(parsed.items)) return [];
      return parsed.items.filter(
        (p): p is Proposal =>
          typeof p === "object" &&
          p !== null &&
          /^[0-9a-f]{12}$/.test(String((p as Proposal).id)) &&
          isTarget((p as Proposal).target) &&
          ["add", "replace", "remove"].includes(String((p as Proposal).op)),
      );
    } catch {
      return [];
    }
  }

  private saveProposals(items: readonly Proposal[]): void {
    this.write(
      PROPOSALS_FILE,
      `${JSON.stringify({ items: items.slice(-PROPOSAL_LIMIT) }, null, 2)}\n`,
    );
  }

  /** Queue a write for the learner. Returns the proposal, or null for a repeat of a pending one. */
  propose(write: Write): Proposal | null {
    const items = this.proposals();
    if (
      items.some(
        (p) =>
          p.op === write.op &&
          p.target === write.target &&
          p.text === write.text &&
          p.old === write.old,
      )
    ) {
      return null;
    }
    const proposal: Proposal = {
      id: randomBytes(6).toString("hex"),
      op: write.op,
      target: write.target,
      ...(write.text !== undefined ? { text: write.text } : {}),
      ...(write.old !== undefined ? { old: write.old } : {}),
      created: this.now().toISOString(),
    };
    this.saveProposals([...items, proposal]);
    return proposal;
  }

  /** Apply or dismiss a proposal. Applying runs every write rule again. */
  resolve(
    id: string,
    decision: "apply" | "dismiss",
  ): WriteResult | { ok: true; dismissed: true } | null {
    if (!/^[0-9a-f]{12}$/.test(id)) return null;
    const items = this.proposals();
    const proposal = items.find((p) => p.id === id);
    if (!proposal) return null;
    this.saveProposals(items.filter((p) => p.id !== id));
    if (decision === "dismiss") return { ok: true, dismissed: true };
    const result = this.apply(proposal, "review", "approved by the learner");
    // The learner approved this: a new note is wanted, a note taken out stays out (CR-02).
    if (result.ok && proposal.op !== "remove") this.unbury(result.text);
    if (result.ok && result.removed !== undefined) this.bury([result.removed]);
    return result;
  }

  /** Append one session entry to today's journal and commit it (D-02: append-only). */
  journal(lines: readonly string[]): string | null {
    if (!this.writable || lines.length === 0) return null;
    const now = this.now();
    const day = now.toISOString().slice(0, 10);
    const name = join("journal", `${day}.md`);
    const time = now.toISOString().slice(11, 16);
    const exists = existsSync(this.path(name));
    const head = exists
      ? ""
      : `# Journal ${day}\n\nSession notes, appended by Libero. Times are UTC.\n`;
    const entry = `\n## ${time}\n\n${lines.map((l) => `- ${oneLine(l)}`).join("\n")}\n`;
    mkdirSync(dirname(this.path(name)), { recursive: true });
    appendFileSync(this.path(name), `${head}${entry}`, "utf8");
    return this.git.commit([name.replace(/\\/g, "/")], `journal: session at ${time} UTC`, [
      "Libero-Journal: session",
    ]);
  }
}

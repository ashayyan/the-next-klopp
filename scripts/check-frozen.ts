// Frozen-id gate CLI (CONT-06, T-05-09, T-05-45).
//   node scripts/check-frozen.ts --staged        HEAD is the base, the git index is the head (pre-commit)
//   node scripts/check-frozen.ts --base <ref>    <ref> (at its merge base with HEAD) is the base, HEAD is the head
// content/frozen.lock.json lists, for every `shipped` lesson, its step ids, quiz item ids and data
// refs. Once frozen, an entry can only grow: a removal, a rename or a data version change fails.
// It also lists the part and item ids of a shipped content/placement/placement.json and the ids of a
// shipped content/roles/role-cards.json (D-25), the course ids of a shipped
// content/pfsa/pfsa.json (ADR 0020), and, per shipped Watch Gym mission under content/watch-gym
// (08-15, D-26), the mission id and its question ids: stored answers point at them, so they only
// grow too, and the ids of the shipped chapters of content/tracks/t01-the-game/chapters.json (08-19, D-02):
// a chapter id is never removed. Those sections are optional: written when a file ships, and kept when a shipped file goes back to draft
// (its stored answers still point at the ids; docs/decisions/0018).
// Three comparisons: the base lock against the head lock; the head lock against the head specs
// (stops "delete from the lock and the spec"); the head specs against the head lock (a shipped
// lesson must be frozen). Additions pass. Exit 0 ok, 1 violations, 2 bad arguments, unknown ref or
// unreadable lock.
// Dependency-free (the guards job has no npm ci): nothing is imported outside node:. Erasable
// TypeScript only. Git is spawned with argument arrays, never a shell.

import { spawnSync } from "node:child_process";

const USAGE = "usage: node scripts/check-frozen.ts --staged | --base <ref>";
const ZERO_SHA = /^0{40,64}$/;

export const LOCK_PATH = "content/frozen.lock.json";
const TRACKS_DIR = "content/tracks";
export const PLACEMENT_PATH = "content/placement/placement.json";
export const ROLE_CARDS_PATH = "content/roles/role-cards.json";
export const PFSA_PATH = "content/pfsa/pfsa.json";
/** Watch Gym missions (08-15): content/watch-gym/level-<n>/<id>/mission.json; fixtures never count. */
export const MISSIONS_DIR = "content/watch-gym";
/** The Track 1 chapter list (08-19): a shipped chapter id is frozen. */
export const CHAPTERS_PATH = "content/tracks/t01-the-game/chapters.json";
const MISSION_PATH = /^content\/watch-gym\/level-[1-5]\/[^/]+\/mission\.json$/;

export interface FrozenEntry {
  steps: string[];
  quiz: string[];
  dataRefs: string[];
}

/** Frozen ids of the shipped placement test: its part ids and every item id, in file order. */
export interface FrozenPlacement {
  parts: string[];
  items: string[];
}

export interface FrozenLock {
  schemaVersion: 1;
  lessons: Record<string, FrozenEntry>;
  placement?: FrozenPlacement;
  roleCards?: string[];
  /** The course ids of the shipped PFSA list (ADR 0020): a stored PFSA answer keeps them. */
  pfsa?: string[];
  /** Each shipped mission id with its question ids (08-15, D-26): a stored Watch Gym attempt keeps them. */
  missions?: Record<string, string[]>;
  /** The ids of the shipped chapters (08-19, D-02): every lesson shipped, an end block, a current record. */
  chapters?: string[];
}

/**
 * The ids found in the placement and role card files, at any status; `null` when a file is absent.
 * A draft file's ids still count against the lock: a shipped file that goes back to draft keeps its
 * frozen ids (docs/decisions/0018). The `*Shipped` flags say which files must be in the lock; when
 * a flag is left out, a file with ids counts as shipped.
 */
export interface HeadContent {
  placement: FrozenPlacement | null;
  roleCards: string[] | null;
  placementShipped?: boolean;
  roleCardsShipped?: boolean;
  /** The course ids of the PFSA list; left out or `null` when there is none. */
  pfsa?: string[] | null;
  pfsaShipped?: boolean;
  /**
   * Every mission file of the tree at any status, by mission id (08-15). Left out when the tree
   * cannot list missions; the lock-to-file comparison for missions then does not run.
   */
  missions?: Record<string, { shipped: boolean; questions: string[] }>;
  /** The chapter ids of chapters.json at any status; `null` when the file is absent, left out when the tree is not read for it (08-19). */
  chapters?: string[] | null;
}

/** What check-frozen needs from one lesson spec. */
export interface SpecLite {
  id: string;
  status: string;
  entry: FrozenEntry;
}

export function emptyLock(): FrozenLock {
  return { schemaVersion: 1, lessons: {} };
}

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : [];
}

function idsOf(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    const id = (item as { id?: unknown } | null)?.id;
    if (typeof id === "string") out.push(id);
  }
  return out;
}

/**
 * The frozen part of a parsed lesson spec: step ids and quiz item ids in spec order, data refs
 * (lesson level plus every step) sorted and unique. `null` when the value has no string id.
 */
export function specLite(spec: unknown): SpecLite | null {
  if (typeof spec !== "object" || spec === null) return null;
  const s = spec as Record<string, unknown>;
  if (typeof s.id !== "string") return null;
  const steps = Array.isArray(s.steps) ? s.steps : [];
  const refs = new Set<string>(stringList(s.dataRefs));
  for (const step of steps) {
    for (const ref of stringList((step as { dataRefs?: unknown } | null)?.dataRefs)) refs.add(ref);
  }
  return {
    id: s.id,
    status: typeof s.status === "string" ? s.status : "",
    entry: {
      steps: idsOf(steps),
      quiz: idsOf(s.quiz),
      dataRefs: [...refs].sort(),
    },
  };
}

/** The ids of a parsed placement file: part ids and item ids (items sit inside parts). */
export function placementLite(
  value: unknown,
): { status: string; parts: string[]; items: string[] } | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const parts = Array.isArray(v.parts) ? v.parts : [];
  const items: string[] = [];
  for (const part of parts) items.push(...idsOf((part as { items?: unknown } | null)?.items));
  return {
    status: typeof v.status === "string" ? v.status : "",
    parts: idsOf(parts),
    items,
  };
}

/** The ids of a parsed role cards file, in file order. */
export function roleCardsLite(value: unknown): { status: string; ids: string[] } | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  return { status: typeof v.status === "string" ? v.status : "", ids: idsOf(v.roles) };
}

/** The course ids of a parsed PFSA list, in file order. */
export function pfsaLite(value: unknown): { status: string; ids: string[] } | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  return { status: typeof v.status === "string" ? v.status : "", ids: idsOf(v.courses) };
}

/** The id, status and question ids of a parsed mission file, in file order. */
export function missionLite(
  value: unknown,
): { id: string; status: string; questions: string[] } | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.id !== "string") return null;
  return {
    id: v.id,
    status: typeof v.status === "string" ? v.status : "",
    questions: idsOf(v.questions),
  };
}

/** The chapter ids of a parsed chapters file, in file order. */
export function chaptersLite(value: unknown): string[] | null {
  if (typeof value !== "object" || value === null) return null;
  return idsOf((value as { chapters?: unknown }).chapters);
}

function readJson(tree: { read(path: string): string | null }, path: string): unknown {
  const text = tree.read(path);
  if (text === null) return null;
  try {
    return JSON.parse(text);
  } catch {
    // A broken file is the content validator's finding; here it counts as absent.
    return null;
  }
}

/** The frozen-id view of the placement and role card files of a tree, at any status. */
export function contentLite(tree: {
  read(path: string): string | null;
  missionPaths?(): string[];
}): HeadContent {
  const placement = placementLite(readJson(tree, PLACEMENT_PATH));
  const cards = roleCardsLite(readJson(tree, ROLE_CARDS_PATH));
  const pfsa = pfsaLite(readJson(tree, PFSA_PATH));
  const content: HeadContent = {
    placement: placement !== null ? { parts: placement.parts, items: placement.items } : null,
    roleCards: cards !== null ? cards.ids : null,
    placementShipped: placement?.status === "shipped",
    roleCardsShipped: cards?.status === "shipped",
    pfsa: pfsa !== null ? pfsa.ids : null,
    pfsaShipped: pfsa?.status === "shipped",
    chapters: chaptersLite(readJson(tree, CHAPTERS_PATH)),
  };
  if (tree.missionPaths !== undefined) {
    const missions: NonNullable<HeadContent["missions"]> = {};
    for (const path of tree.missionPaths().sort()) {
      const lite = missionLite(readJson(tree, path.trim()));
      if (lite !== null && missions[lite.id] === undefined) {
        missions[lite.id] = { shipped: lite.status === "shipped", questions: lite.questions };
      }
    }
    content.missions = missions;
  }
  return content;
}

/** Parses a lock file. Throws an Error with a plain message when the shape is wrong. */
export function parseLock(text: string): FrozenLock {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error(`${LOCK_PATH} is not valid JSON`);
  }
  const lessons = (raw as { lessons?: unknown } | null)?.lessons;
  if (typeof lessons !== "object" || lessons === null || Array.isArray(lessons)) {
    throw new Error(`${LOCK_PATH} has no "lessons" object`);
  }
  const out: Record<string, FrozenEntry> = {};
  for (const [id, value] of Object.entries(lessons)) {
    const v = value as Record<string, unknown> | null;
    if (
      typeof v !== "object" ||
      v === null ||
      !Array.isArray(v.steps) ||
      !Array.isArray(v.quiz) ||
      !Array.isArray(v.dataRefs)
    ) {
      throw new Error(`${LOCK_PATH}: lesson “${id}” needs steps, quiz and dataRefs lists`);
    }
    out[id] = {
      steps: stringList(v.steps),
      quiz: stringList(v.quiz),
      dataRefs: stringList(v.dataRefs),
    };
  }
  const lock: FrozenLock = { schemaVersion: 1, lessons: out };
  const rawPlacement = (raw as { placement?: unknown }).placement;
  if (typeof rawPlacement === "object" && rawPlacement !== null && !Array.isArray(rawPlacement)) {
    const pl = rawPlacement as Record<string, unknown>;
    lock.placement = { parts: stringList(pl.parts), items: stringList(pl.items) };
  }
  const rawCards = (raw as { roleCards?: unknown }).roleCards;
  if (Array.isArray(rawCards)) lock.roleCards = stringList(rawCards);
  const rawPfsa = (raw as { pfsa?: unknown }).pfsa;
  if (Array.isArray(rawPfsa)) lock.pfsa = stringList(rawPfsa);
  const rawMissions = (raw as { missions?: unknown }).missions;
  if (typeof rawMissions === "object" && rawMissions !== null && !Array.isArray(rawMissions)) {
    const missions: Record<string, string[]> = {};
    for (const [id, questions] of Object.entries(rawMissions)) missions[id] = stringList(questions);
    lock.missions = missions;
  }
  const rawChapters = (raw as { chapters?: unknown }).chapters;
  if (Array.isArray(rawChapters)) lock.chapters = stringList(rawChapters);
  return lock;
}

/** Entries counted in a lock: lessons, steps, quiz items and data refs. */
export function countEntries(lock: FrozenLock): number {
  let n = 0;
  for (const e of Object.values(lock.lessons)) {
    n += 1 + e.steps.length + e.quiz.length + e.dataRefs.length;
  }
  if (lock.placement) n += lock.placement.parts.length + lock.placement.items.length;
  if (lock.roleCards) n += lock.roleCards.length;
  if (lock.pfsa) n += lock.pfsa.length;
  if (lock.missions) {
    for (const questions of Object.values(lock.missions)) n += 1 + questions.length;
  }
  if (lock.chapters) n += lock.chapters.length;
  return n;
}

function message(kind: string, id: string, lesson: string, what: string): string {
  return `check-frozen: ${kind} “${id}” in lesson “${lesson}” was ${what}. Shipped ids and data versions are frozen; add a new id instead.`;
}

function splitRef(ref: string): { dataset: string; version: string; file: string } | null {
  const parts = ref.split("/");
  if (parts.length < 3) return null;
  const [dataset = "", version = "", ...rest] = parts;
  return { dataset, version, file: rest.join("/") };
}

/** Frozen ids of one kind that vanished between two lists. A new id at the same place is a rename. */
function diffIds(
  kind: string,
  lesson: string,
  frozen: readonly string[],
  now: readonly string[],
): string[] {
  const out: string[] = [];
  frozen.forEach((id, index) => {
    if (now.includes(id)) return;
    const there = now[index];
    const renamed = there !== undefined && !frozen.includes(there);
    out.push(message(kind, id, lesson, renamed ? "renamed" : "removed"));
  });
  return out;
}

function diffDataRefs(lesson: string, frozen: readonly string[], now: readonly string[]): string[] {
  const out: string[] = [];
  for (const ref of frozen) {
    if (now.includes(ref)) continue;
    const old = splitRef(ref);
    const moved = old
      ? now
          .map(splitRef)
          .find((n) => n !== null && n.dataset === old.dataset && n.file === old.file)
      : undefined;
    out.push(
      old && moved
        ? message("data ref", ref, lesson, `changed from ${old.version} to ${moved.version}`)
        : message("data ref", ref, lesson, "removed"),
    );
  }
  return out;
}

function removedLine(kind: string, id: string): string {
  return `frozen: ${kind} id “${id}” was removed or renamed. Shipped ids only grow; restore it.`;
}

/** One line per frozen id of `kind` that `now` no longer holds. */
function diffFlat(kind: string, frozen: readonly string[], now: readonly string[]): string[] {
  return frozen.filter((id) => !now.includes(id)).map((id) => removedLine(kind, id));
}

/** A removed or renamed mission id or question id of the frozen missions section (08-15, ADR 0018). */
function diffMissions(
  frozen: Record<string, string[]>,
  now: Record<string, string[]> | undefined,
): string[] {
  const out: string[] = [];
  for (const id of Object.keys(frozen).sort()) {
    const questions = now?.[id];
    if (questions === undefined) {
      out.push(removedLine("mission", id));
      continue;
    }
    for (const q of frozen[id] ?? []) {
      if (!questions.includes(q)) {
        out.push(
          `frozen: question id “${q}” of mission “${id}” was removed or renamed. Shipped ids only grow; restore it.`,
        );
      }
    }
  }
  return out;
}

/** A removed chapter id of the frozen chapters section (08-19, D-02, ADR 0018). */
function diffChapters(frozen: readonly string[], now: readonly string[]): string[] {
  return frozen
    .filter((id) => !now.includes(id))
    .map(
      (id) =>
        `check-frozen: Chapter “${id}” was shipped and its id is frozen. Restore it; shipped ids never go away.`,
    );
}

function diffPlacement(frozen: FrozenPlacement, now: FrozenPlacement | undefined): string[] {
  return [
    ...diffFlat("placement part", frozen.parts, now?.parts ?? []),
    ...diffFlat("placement item", frozen.items, now?.items ?? []),
  ];
}

function diffEntry(lesson: string, frozen: FrozenEntry, now: FrozenEntry): string[] {
  return [
    ...diffIds("step", lesson, frozen.steps, now.steps),
    ...diffIds("quiz item", lesson, frozen.quiz, now.quiz),
    ...diffDataRefs(lesson, frozen.dataRefs, now.dataRefs),
  ];
}

/**
 * Every frozen-id violation, as terminal lines in a stable order, without duplicates.
 * `baseLock` is `null` when the base has no lock (nothing was frozen yet).
 * `headSpecs` holds the lessons under content/tracks at the head, keyed by lesson id.
 * `headContent` holds the ids of the placement and role card files at the head (any status, with
 * which are shipped); when it is left out, only the locks are compared for those two sections.
 */
export function findFrozenViolations(
  baseLock: FrozenLock | null,
  headLock: FrozenLock,
  headSpecs: ReadonlyMap<string, SpecLite>,
  headContent?: HeadContent,
): string[] {
  const found: string[] = [];

  if (baseLock !== null) {
    for (const lesson of Object.keys(baseLock.lessons).sort()) {
      const frozen = baseLock.lessons[lesson];
      if (frozen === undefined) continue;
      const now = headLock.lessons[lesson];
      if (now === undefined) found.push(message("lesson", lesson, lesson, "removed"));
      else found.push(...diffEntry(lesson, frozen, now));
    }
  }

  for (const lesson of Object.keys(headLock.lessons).sort()) {
    const frozen = headLock.lessons[lesson];
    if (frozen === undefined) continue;
    const spec = headSpecs.get(lesson);
    if (spec === undefined) found.push(message("lesson", lesson, lesson, "removed"));
    else found.push(...diffEntry(lesson, frozen, spec.entry));
  }

  for (const lesson of [...headSpecs.keys()].sort()) {
    if (headSpecs.get(lesson)?.status === "shipped" && headLock.lessons[lesson] === undefined) {
      found.push(
        `check-frozen: lesson “${lesson}” is shipped but not in ${LOCK_PATH}. Run npm run content:freeze, then commit the lock.`,
      );
    }
  }

  // Placement and role card ids: base lock to head lock, then head lock to the head files.
  if (baseLock?.placement) found.push(...diffPlacement(baseLock.placement, headLock.placement));
  if (baseLock?.roleCards) {
    found.push(...diffFlat("role card", baseLock.roleCards, headLock.roleCards ?? []));
  }
  if (baseLock?.pfsa) found.push(...diffFlat("PFSA course", baseLock.pfsa, headLock.pfsa ?? []));
  if (baseLock?.missions) found.push(...diffMissions(baseLock.missions, headLock.missions));
  if (baseLock?.chapters) found.push(...diffChapters(baseLock.chapters, headLock.chapters ?? []));
  if (headContent !== undefined) {
    if (headLock.chapters && headContent.chapters !== undefined) {
      found.push(...diffChapters(headLock.chapters, headContent.chapters ?? []));
    }
    if (headLock.placement) {
      found.push(...diffPlacement(headLock.placement, headContent.placement ?? undefined));
    }
    if (headLock.roleCards) {
      found.push(...diffFlat("role card", headLock.roleCards, headContent.roleCards ?? []));
    }
    if (headLock.pfsa) {
      found.push(...diffFlat("PFSA course", headLock.pfsa, headContent.pfsa ?? []));
    }
    if (headContent.missions !== undefined) {
      const now: Record<string, string[]> = {};
      for (const [id, m] of Object.entries(headContent.missions)) now[id] = m.questions;
      if (headLock.missions) found.push(...diffMissions(headLock.missions, now));
      for (const id of Object.keys(headContent.missions).sort()) {
        if (headContent.missions[id]?.shipped && headLock.missions?.[id] === undefined) {
          found.push(
            `check-frozen: mission “${id}” is shipped but its ids are not in ${LOCK_PATH}. Run npm run content:freeze, then commit the lock.`,
          );
        }
      }
    }
    const placementShipped = headContent.placementShipped ?? headContent.placement !== null;
    const roleCardsShipped = headContent.roleCardsShipped ?? headContent.roleCards !== null;
    if (headContent.placement !== null && placementShipped && headLock.placement === undefined) {
      found.push(
        `check-frozen: placement is shipped but its ids are not in ${LOCK_PATH}. Run npm run content:freeze, then commit the lock.`,
      );
    }
    if (headContent.roleCards !== null && roleCardsShipped && headLock.roleCards === undefined) {
      found.push(
        `check-frozen: role cards are shipped but their ids are not in ${LOCK_PATH}. Run npm run content:freeze, then commit the lock.`,
      );
    }
    const pfsaIds = headContent.pfsa ?? null;
    const pfsaShipped = headContent.pfsaShipped ?? pfsaIds !== null;
    if (pfsaIds !== null && pfsaShipped && headLock.pfsa === undefined) {
      found.push(
        `check-frozen: the PFSA course list is shipped but its course ids are not in ${LOCK_PATH}. Run npm run content:freeze, then commit the lock.`,
      );
    }
  }

  return [...new Set(found)];
}

function git(args: string[]): { status: number; stdout: string; stderr: string } {
  const r = spawnSync("git", ["-c", "core.quotePath=false", ...args], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return { status: r.status ?? 1, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

/** A tree to read: a commit-ish (`git show <rev>:<path>`) or the index (`git show :<path>`). */
export interface Tree {
  read(path: string): string | null;
  lessonSpecPaths(): string[];
  /** The mission.json files under content/watch-gym (08-15); a tree that leaves it out has no missions. */
  missionPaths?(): string[];
}

/** git's words for a path that is not in the commit or the index (as opposed to a git failure). */
export const MISSING_PATH = /does not exist|exists on disk, but not in/;

type GitRun = (args: string[]) => { status: number; stdout: string; stderr: string };

/**
 * The file at `spec` (`<rev>:<path>` or `:<path>`), or `null` when git says the path is not there.
 * Any other failure throws (IN-03): a git error must not read as "nothing frozen" and pass.
 */
export function gitShow(spec: string, run: GitRun = git): string | null {
  const r = run(["show", spec]);
  if (r.status === 0) return r.stdout;
  if (MISSING_PATH.test(r.stderr)) return null;
  throw new Error(`git show ${spec} failed: ${r.stderr.trim() || `exit ${r.status}`}`);
}

function gitList(args: string[]): string[] {
  const r = git(args);
  if (r.status !== 0) {
    throw new Error(`git ${args[0]} failed: ${r.stderr.trim() || `exit ${r.status}`}`);
  }
  return r.stdout.split("\n").filter(isSpecPath);
}

function gitMissionList(args: string[]): string[] {
  const r = git(args);
  if (r.status !== 0) {
    throw new Error(`git ${args[0]} failed: ${r.stderr.trim() || `exit ${r.status}`}`);
  }
  return r.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => MISSION_PATH.test(line));
}

function commitTree(rev: string): Tree {
  return {
    read: (path) => gitShow(`${rev}:${path}`),
    lessonSpecPaths: () => gitList(["ls-tree", "-r", "--name-only", rev, "--", TRACKS_DIR]),
    missionPaths: () => gitMissionList(["ls-tree", "-r", "--name-only", rev, "--", MISSIONS_DIR]),
  };
}

function indexTree(): Tree {
  return {
    read: (path) => gitShow(`:${path}`),
    lessonSpecPaths: () => gitList(["ls-files", "--", TRACKS_DIR]),
    missionPaths: () => gitMissionList(["ls-files", "--", MISSIONS_DIR]),
  };
}

function isSpecPath(line: string): boolean {
  const path = line.trim();
  return path.startsWith(`${TRACKS_DIR}/`) && path.endsWith("/lesson.json");
}

function readLock(tree: Tree): FrozenLock | null {
  const text = tree.read(LOCK_PATH);
  return text === null ? null : parseLock(text);
}

/**
 * The head specs by id, plus one line per id that two spec files share (WR-10): with a duplicate,
 * a second spec that keeps the frozen ids could shadow the real lesson, so it fails outright.
 */
export function readSpecs(tree: Tree): { specs: Map<string, SpecLite>; duplicates: string[] } {
  const specs = new Map<string, SpecLite>();
  const paths = new Map<string, string>();
  const duplicates: string[] = [];
  for (const path of tree.lessonSpecPaths().sort()) {
    const text = tree.read(path.trim());
    if (text === null) continue;
    try {
      const lite = specLite(JSON.parse(text));
      if (lite === null) continue;
      const first = paths.get(lite.id);
      if (first !== undefined) {
        duplicates.push(
          `check-frozen: lesson id “${lite.id}” is used by both ${first} and ${path.trim()}. Give every lesson its own id.`,
        );
        continue;
      }
      paths.set(lite.id, path.trim());
      specs.set(lite.id, lite);
    } catch {
      // A broken spec is the content validator's finding; here it counts as absent.
    }
  }
  return { specs, duplicates };
}

function compare(baseTree: Tree | null, headTree: Tree): number {
  let baseLock: FrozenLock | null = null;
  let headLock: FrozenLock;
  let head: ReturnType<typeof readSpecs>;
  try {
    baseLock = baseTree === null ? null : readLock(baseTree);
    headLock = readLock(headTree) ?? emptyLock();
    // A git failure here (not a missing path) is exit 2, never a silent pass (IN-03).
    head = readSpecs(headTree);
  } catch (error) {
    console.error(`check-frozen: ${(error as Error).message}`);
    return 2;
  }
  let headContent: HeadContent;
  try {
    headContent = contentLite(headTree);
  } catch (error) {
    console.error(`check-frozen: ${(error as Error).message}`);
    return 2;
  }
  const violations = [
    ...head.duplicates,
    ...findFrozenViolations(baseLock, headLock, head.specs, headContent),
  ];
  if (violations.length > 0) {
    for (const line of violations) console.error(line);
    return 1;
  }
  console.log(`check-frozen: ${countEntries(headLock)} frozen entries unchanged.`);
  return 0;
}

export function main(argv: string[]): number {
  const mode = argv[0];
  if (mode === "--staged" && argv.length === 1) {
    const head = git(["rev-parse", "--verify", "--quiet", "HEAD^{commit}"]);
    if (head.status !== 0) {
      console.log("check-frozen: no commit yet, nothing frozen.");
      return 0;
    }
    return compare(commitTree("HEAD"), indexTree());
  }
  if (mode === "--base" && argv.length === 2 && argv[1]) {
    const base = argv[1];
    if (ZERO_SHA.test(base)) {
      console.log("check-frozen: base is all zeros (first push of a branch), nothing to compare");
      return 0;
    }
    const known = git(["rev-parse", "--verify", "--quiet", `${base}^{commit}`]);
    if (known.status !== 0) {
      console.error(`check-frozen: unknown ref: ${base}`);
      return 2;
    }
    const mergeBase = git(["merge-base", base, "HEAD"]);
    const rev =
      mergeBase.status === 0 && mergeBase.stdout.trim() !== "" ? mergeBase.stdout.trim() : base;
    return compare(commitTree(rev), commitTree("HEAD"));
  }
  console.error(USAGE);
  return 2;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));

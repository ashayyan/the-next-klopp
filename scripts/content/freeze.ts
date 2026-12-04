// Frozen-id lock generator (CONT-06): `npm run content:freeze`.
//   node scripts/content/freeze.ts [--root <dir>] [--check]
// Writes content/frozen.lock.json: for every `shipped` lesson under content/tracks, its lesson id,
// step ids, quiz item ids and data refs (dataset version included). When the placement file
// (content/placement/placement.json), the role cards file (content/roles/role-cards.json) or the
// PFSA course list (content/pfsa/pfsa.json, ADR 0020) is shipped, its part and item ids, its role
// card ids or its course ids are frozen too (D-25); so is each shipped Watch Gym mission under
// content/watch-gym (mission id and question ids, 08-15, D-26), and so is each shipped chapter of
// content/tracks/t01-the-game/chapters.json (its id, 08-19, D-02: every lesson shipped, an end block
// and a current verification record); a draft file adds nothing, unless the lock already froze it: a shipped file that
// goes back to draft keeps its ids frozen (docs/decisions/0018). Fixtures (content/_fixtures) are
// never frozen.
// `--check` exits 1 when the committed lock differs from a fresh one.
// Reads lessons with JSON.parse only. Erasable TypeScript only.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CHAPTERS_PATH,
  chaptersLite,
  type FrozenLock,
  LOCK_PATH,
  MISSIONS_DIR,
  missionLite,
  PFSA_PATH,
  PLACEMENT_PATH,
  parseLock,
  pfsaLite,
  placementLite,
  ROLE_CARDS_PATH,
  roleCardsLite,
  specLite,
} from "../check-frozen.ts";
import { chapterSha256 } from "../lib/content/contentHash.ts";
import { discoverLessonDirs } from "../lib/content/discover.ts";

const USAGE = "usage: node scripts/content/freeze.ts [--root <dir>] [--check]";
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

/**
 * Lesson spec files of `content/tracks/<track>/<chapter>/<lesson>/lesson.json`, in a stable order,
 * found by the same walk as the validator and the build (IN-07).
 */
function trackSpecFiles(root: string): string[] {
  return discoverLessonDirs(root)
    .filter((l) => !l.fixture)
    .map((l) => join(root, ...l.dir.split("/"), "lesson.json"));
}

/**
 * The mission files of content/watch-gym/level-<n>/<id>/mission.json, repo-relative, in a stable
 * order. Fixtures live under content/_fixtures and are never frozen.
 */
function missionFiles(root: string): string[] {
  const base = join(root, ...MISSIONS_DIR.split("/"));
  if (!existsSync(base)) return [];
  const dirs = (abs: string) =>
    readdirSync(abs, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
      .sort();
  const out: string[] = [];
  for (const level of dirs(base).filter((name) => /^level-[1-5]$/.test(name))) {
    for (const id of dirs(join(base, level))) {
      const rel = `${MISSIONS_DIR}/${level}/${id}/mission.json`;
      if (existsSync(join(root, ...rel.split("/")))) out.push(rel);
    }
  }
  return out;
}

/** A content JSON file as parsed data, or `null` when it is absent. Throws when it is not JSON. */
function readContentJson(root: string, rel: string): unknown {
  const file = join(root, ...rel.split("/"));
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    throw new Error(`${file} is not valid JSON`);
  }
}

/**
 * The lock committed in the tree, or `null` when it is absent or unreadable. An unreadable lock
 * keeps no draft ids; check-frozen then reports every frozen id the new lock drops.
 */
function currentLock(root: string): FrozenLock | null {
  const file = join(root, ...LOCK_PATH.split("/"));
  if (!existsSync(file)) return null;
  try {
    return parseLock(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

/**
 * The ids of the chapters that have shipped: every listed lesson is shipped (`status` by lesson id), the
 * chapter has an end block, and `<folder of chapters.json>/verification/<id>.json` holds a record whose
 * hash is the chapter's current hash (08-19). A chapter file that is absent or not JSON has none.
 */
function shippedChapters(root: string, statuses: ReadonlyMap<string, string>): string[] {
  const file = readContentJson(root, CHAPTERS_PATH);
  const list = (file as { chapters?: unknown } | null)?.chapters;
  if (!Array.isArray(list)) return [];
  const folder = CHAPTERS_PATH.slice(0, CHAPTERS_PATH.lastIndexOf("/"));
  const ids: string[] = [];
  for (const entry of list) {
    const chapter = entry as {
      id?: unknown;
      title?: unknown;
      lessons?: unknown;
      author?: unknown;
      end?: unknown;
    } | null;
    if (typeof chapter?.id !== "string" || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(chapter.id)) continue;
    const lessons = Array.isArray(chapter.lessons) ? chapter.lessons : [];
    if (lessons.length === 0 || chapter.end === undefined || typeof chapter.title !== "string") {
      continue;
    }
    if (!lessons.every((id) => typeof id === "string" && statuses.get(id) === "shipped")) continue;
    let record: unknown;
    try {
      record = readContentJson(root, `${folder}/verification/${chapter.id}.json`);
    } catch {
      continue;
    }
    const sha = (record as { contentSha256?: unknown } | null)?.contentSha256;
    const current = chapterSha256({
      id: chapter.id,
      title: chapter.title,
      lessons: lessons as string[],
      author: typeof chapter.author === "string" ? chapter.author : undefined,
      end: chapter.end as object,
    });
    if (sha === current) ids.push(chapter.id);
  }
  return ids;
}

/** The lock for the shipped lessons of a content tree. Throws on a spec that is not valid JSON. */
export function buildLock(root: string): FrozenLock {
  const lessons: FrozenLock["lessons"] = {};
  const statuses = new Map<string, string>();
  for (const file of trackSpecFiles(root)) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(file, "utf8"));
    } catch {
      throw new Error(`${file} is not valid JSON`);
    }
    const lite = specLite(parsed);
    if (lite === null) continue;
    statuses.set(lite.id, lite.status);
    if (lite.status !== "shipped") continue;
    lessons[lite.id] = lite.entry;
  }
  const sorted: FrozenLock["lessons"] = {};
  for (const id of Object.keys(lessons).sort()) {
    const entry = lessons[id];
    if (entry !== undefined) sorted[id] = entry;
  }
  const lock: FrozenLock = { schemaVersion: 1, lessons: sorted };
  // Once frozen, always frozen: the ids of a file the current lock holds stay in it while it is a draft.
  const before = currentLock(root);
  const placement = placementLite(readContentJson(root, PLACEMENT_PATH));
  if (placement !== null && (placement.status === "shipped" || before?.placement !== undefined)) {
    lock.placement = { parts: placement.parts, items: placement.items };
  }
  const cards = roleCardsLite(readContentJson(root, ROLE_CARDS_PATH));
  if (cards !== null && (cards.status === "shipped" || before?.roleCards !== undefined)) {
    lock.roleCards = cards.ids;
  }
  const pfsa = pfsaLite(readContentJson(root, PFSA_PATH));
  if (pfsa !== null && (pfsa.status === "shipped" || before?.pfsa !== undefined)) {
    lock.pfsa = pfsa.ids;
  }
  // Missions: each shipped one, and each the committed lock already froze (shipped, then back to draft).
  const missions: Record<string, string[]> = {};
  for (const rel of missionFiles(root)) {
    const lite = missionLite(readContentJson(root, rel));
    if (lite === null) continue;
    if (lite.status === "shipped" || before?.missions?.[lite.id] !== undefined) {
      missions[lite.id] = lite.questions;
    }
  }
  if (Object.keys(missions).length > 0) {
    const sorted: Record<string, string[]> = {};
    for (const id of Object.keys(missions).sort()) sorted[id] = missions[id] ?? [];
    lock.missions = sorted;
  }
  // Chapters: each shipped one, and each the committed lock already froze (shipped, then edited or reverted).
  const known = chaptersLite(readContentJson(root, CHAPTERS_PATH)) ?? [];
  const shipped = new Set(shippedChapters(root, statuses));
  for (const id of before?.chapters ?? []) if (known.includes(id)) shipped.add(id);
  if (shipped.size > 0) lock.chapters = [...shipped].sort();
  return lock;
}

export function renderLock(lock: FrozenLock): string {
  return `${JSON.stringify(lock, null, 2)}\n`;
}

export function main(argv: string[]): number {
  let root = REPO_ROOT;
  let check = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--check") check = true;
    else if (arg === "--root" && argv[i + 1] !== undefined) {
      root = resolve(argv[i + 1] ?? "");
      i += 1;
    } else {
      console.error(USAGE);
      return 2;
    }
  }
  let text: string;
  try {
    text = renderLock(buildLock(root));
  } catch (error) {
    console.error(`content:freeze: ${(error as Error).message}`);
    return 1;
  }
  const out = join(root, ...LOCK_PATH.split("/"));
  const current = existsSync(out) ? readFileSync(out, "utf8") : null;
  const count = (JSON.parse(text) as FrozenLock).lessons;
  const n = Object.keys(count).length;
  if (check) {
    if (current !== text) {
      console.error(`content:freeze: ${LOCK_PATH} is out of date. Run npm run content:freeze.`);
      return 1;
    }
    console.log(`content:freeze: ${LOCK_PATH} is current (${n} shipped lessons).`);
    return 0;
  }
  if (current !== text) {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, text);
  }
  console.log(`content:freeze: ${n} shipped lessons frozen in ${LOCK_PATH}.`);
  return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));

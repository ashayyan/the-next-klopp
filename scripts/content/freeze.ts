// Frozen-id lock generator (CONT-06): `npm run content:freeze`.
//   node scripts/content/freeze.ts [--root <dir>] [--check]
// Writes content/frozen.lock.json: for every `shipped` lesson under content/tracks, its lesson id,
// step ids, quiz item ids and data refs (dataset version included). Fixtures (content/_fixtures)
// are never frozen. `--check` exits 1 when the committed lock differs from a fresh one.
// Reads lessons with JSON.parse only. Erasable TypeScript only.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type FrozenLock, LOCK_PATH, specLite } from "../check-frozen.ts";

const USAGE = "usage: node scripts/content/freeze.ts [--root <dir>] [--check]";
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");

function subdirs(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

/** Lesson spec files of `content/tracks/<track>/<chapter>/<lesson>/lesson.json`, in a stable order. */
function trackSpecFiles(root: string): string[] {
  const base = join(root, "content", "tracks");
  const files: string[] = [];
  for (const track of subdirs(base)) {
    for (const chapter of subdirs(join(base, track))) {
      for (const lesson of subdirs(join(base, track, chapter))) {
        const file = join(base, track, chapter, lesson, "lesson.json");
        if (existsSync(file)) files.push(file);
      }
    }
  }
  return files;
}

/** The lock for the shipped lessons of a content tree. Throws on a spec that is not valid JSON. */
export function buildLock(root: string): FrozenLock {
  const lessons: FrozenLock["lessons"] = {};
  for (const file of trackSpecFiles(root)) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(readFileSync(file, "utf8"));
    } catch {
      throw new Error(`${file} is not valid JSON`);
    }
    const lite = specLite(parsed);
    if (lite === null || lite.status !== "shipped") continue;
    lessons[lite.id] = lite.entry;
  }
  const sorted: FrozenLock["lessons"] = {};
  for (const id of Object.keys(lessons).sort()) {
    const entry = lessons[id];
    if (entry !== undefined) sorted[id] = entry;
  }
  return { schemaVersion: 1, lessons: sorted };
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

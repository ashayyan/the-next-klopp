// The one answer to "which folders are lessons" (IN-07): the validator (context.ts), the build's
// virtual module (vite-plugin.ts) and the frozen-id lock (scripts/content/freeze.ts) all walk the
// tree through this function, so they cannot disagree. node: imports only, so the freezer stays
// light. Erasable TypeScript only.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

/** Validator test material: never part of a normal run (05-03). */
export const INVALID_FIXTURES_DIR = "content/_fixtures/invalid";

function subdirs(abs: string): string[] {
  if (!existsSync(abs)) return [];
  return readdirSync(abs, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

const abs = (root: string, rel: string) => join(root, ...rel.split("/"));

/**
 * Lesson folders under the root, in a stable order:
 * `content/tracks/<track>/<chapter>/<lesson>/` and `content/_fixtures/<lesson>/`
 * (never `content/_fixtures/invalid/`). A folder is a lesson when it holds lesson.json.
 */
export function discoverLessonDirs(root: string): { dir: string; fixture: boolean }[] {
  const found: { dir: string; fixture: boolean }[] = [];
  const tracks = "content/tracks";
  for (const track of subdirs(abs(root, tracks))) {
    for (const chapter of subdirs(abs(root, `${tracks}/${track}`))) {
      for (const lesson of subdirs(abs(root, `${tracks}/${track}/${chapter}`))) {
        const dir = `${tracks}/${track}/${chapter}/${lesson}`;
        if (existsSync(abs(root, `${dir}/lesson.json`))) found.push({ dir, fixture: false });
      }
    }
  }
  for (const lesson of subdirs(abs(root, "content/_fixtures"))) {
    const dir = `content/_fixtures/${lesson}`;
    if (dir === INVALID_FIXTURES_DIR) continue;
    if (existsSync(abs(root, `${dir}/lesson.json`))) found.push({ dir, fixture: true });
  }
  return found;
}

// Dist bundle gate CLI.
//   node scripts/check-bundle.ts [--dist dist] [--manifest deploy/deny-manifest.json] [--allow-fixtures]
// --allow-fixtures skips the titles of fixture lessons in the content-leak rule (the fixtures build
// in dist-walker/ contains them on purpose) and the fixtures-only walker hooks (rule fixture-leak).
// Titles of other lessons that are not shipped, and dev-only text, still fail. The course names of
// a PFSA list that is not shipped (content/pfsa/pfsa.json, ADR 0020) fail too, unless --allow-fixtures
// (the fixtures build carries draft content files on purpose, as the walker needs them). The title and
// question text of every Watch Gym mission that is not shipped, and of every fixture mission, fail
// the same way (08-08, T-08-17), unless --allow-fixtures.
// Exit 0 clean, 1 violations, 2 bad arguments, missing dist or an unreadable lesson manifest.
// Dependency-free apart from zod (via the shared libs). Erasable TypeScript only.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { checkBundle, type DistFile } from "./lib/bundle.ts";
import { loadDenyManifest } from "./lib/globs.ts";

const USAGE =
  "usage: node scripts/check-bundle.ts [--dist dist] [--manifest <file>] [--allow-fixtures]";
const LESSON_MANIFEST = "content/lesson-manifest.json";
/** The PFSA course list: its names may ship only with the file (ADR 0020). */
const PFSA_FILE = "content/pfsa/pfsa.json";
/** Watch Gym mission folders: `<root>/level-<n>/<id>/mission.json`; fixtures under the second. */
const MISSION_ROOTS = ["content/watch-gym", "content/_fixtures/watch-gym"];
// Everything that can carry a path marker as text. Binary assets (wasm, images, fonts) are only
// hashed, sized and checked by name.
const TEXT_EXTENSIONS = [
  ".js",
  ".mjs",
  ".html",
  ".css",
  ".json",
  ".map",
  ".svg",
  ".txt",
  ".csv",
  ".tsv",
  ".xml",
  ".webmanifest",
  ".ndjson",
  ".jsonl",
];

function parseArgs(
  argv: string[],
): { dist: string; manifest: string; allowFixtures: boolean } | null {
  let dist = "dist";
  let manifest = "deploy/deny-manifest.json";
  let allowFixtures = false;
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i];
    if (flag === "--allow-fixtures") {
      allowFixtures = true;
      continue;
    }
    const value = argv[i + 1];
    if (value === undefined) return null;
    if (flag === "--dist") dist = value;
    else if (flag === "--manifest") manifest = value;
    else return null;
    i++;
  }
  return { dist, manifest, allowFixtures };
}

/**
 * Titles and ids that must not appear in a shipped chunk: every lesson that is not shipped, plus
 * fixture lessons unless they are allowed. Null when the lesson manifest cannot be read or parsed.
 */
function leaksFrom(
  path: string,
  allowFixtures: boolean,
): { titles: string[]; ids: string[] } | null {
  try {
    const parsed: unknown = JSON.parse(readFileSync(path, "utf8"));
    const lessons = (parsed as { lessons?: unknown }).lessons;
    if (!Array.isArray(lessons)) return null;
    const titles: string[] = [];
    const ids: string[] = [];
    for (const entry of lessons) {
      const lesson = entry as {
        id?: unknown;
        title?: unknown;
        status?: unknown;
        fixture?: unknown;
      };
      if (typeof lesson.title !== "string" || typeof lesson.id !== "string") return null;
      const isFixture = lesson.fixture === true;
      if (isFixture ? !allowFixtures : lesson.status !== "shipped") {
        titles.push(lesson.title);
        ids.push(lesson.id);
      }
    }
    return { titles, ids };
  } catch {
    return null;
  }
}

/**
 * Text that must not appear in a shipped chunk because its content file is not shipped: the course
 * names of a draft PFSA list, unless fixtures are allowed. Empty without the file; null when the file
 * cannot be read or has no course list.
 */
function contentLeaksFrom(path: string, allowFixtures: boolean): string[] | null {
  if (!existsSync(path)) return [];
  try {
    const parsed = JSON.parse(readFileSync(path, "utf8")) as {
      status?: unknown;
      courses?: unknown;
    };
    if (!Array.isArray(parsed.courses)) return null;
    if (allowFixtures || parsed.status === "shipped") return [];
    const names: string[] = [];
    for (const course of parsed.courses) {
      const name = (course as { name?: unknown } | null)?.name;
      if (typeof name !== "string") return null;
      names.push(name);
    }
    return names;
  } catch {
    return null;
  }
}

/** The sub-folder names of a folder, sorted; none when it is missing. */
function folders(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

/**
 * Text that must not appear in a shipped chunk because its mission is not in the study build: the
 * title and every question prompt of a mission that is not `shipped`, and of every fixture mission
 * (08-08, T-08-17). Read as raw JSON, without the schema, so a broken file still guards its text.
 * Empty with `allowFixtures` (the fixtures build carries them on purpose); null when a mission file
 * cannot be read.
 */
export function missionLeaksFrom(root: string, allowFixtures: boolean): string[] | null {
  if (allowFixtures) return [];
  const texts: string[] = [];
  for (const base of MISSION_ROOTS) {
    const fixture = base.startsWith("content/_fixtures/");
    const baseDir = join(root, ...base.split("/"));
    for (const level of folders(baseDir).filter((name) => /^level-\d+$/.test(name))) {
      for (const id of folders(join(baseDir, level))) {
        const file = join(baseDir, level, id, "mission.json");
        if (!existsSync(file)) continue;
        try {
          const mission = JSON.parse(readFileSync(file, "utf8")) as {
            status?: unknown;
            title?: unknown;
            questions?: unknown;
          };
          if (!fixture && mission.status === "shipped") continue;
          if (typeof mission.title === "string") texts.push(mission.title);
          for (const q of Array.isArray(mission.questions) ? mission.questions : []) {
            const prompt = (q as { prompt?: unknown } | null)?.prompt;
            if (typeof prompt === "string") texts.push(prompt);
          }
        } catch {
          return null;
        }
      }
    }
  }
  return texts;
}

/** Regular files go to `files`; symlinks are never followed or hashed, so they are reported. */
function walk(
  dir: string,
  files: string[] = [],
  links: string[] = [],
): { files: string[]; links: string[] } {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isSymbolicLink()) links.push(full);
    else if (entry.isDirectory()) walk(full, files, links);
    else if (entry.isFile()) files.push(full);
  }
  return { files, links };
}

function toDistFile(root: string, full: string): DistFile {
  const bytes = readFileSync(full);
  const lower = full.toLowerCase();
  const isText = TEXT_EXTENSIONS.some((e) => lower.endsWith(e));
  return {
    path: relative(root, full).replace(/\\/g, "/"),
    bytes: statSync(full).size,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    text: isText ? bytes.toString("utf8") : null,
  };
}

function main(argv: string[]): number {
  const args = parseArgs(argv);
  if (args === null) {
    console.error(USAGE);
    return 2;
  }
  if (!existsSync(args.dist) || !statSync(args.dist).isDirectory()) {
    console.error(`check-bundle: dist folder not found: ${args.dist}`);
    return 2;
  }
  const leaks = leaksFrom(LESSON_MANIFEST, args.allowFixtures);
  if (leaks === null) {
    console.error(`check-bundle: cannot read ${LESSON_MANIFEST}; run npm run validate first`);
    return 2;
  }
  const contentLeaks = contentLeaksFrom(PFSA_FILE, args.allowFixtures);
  if (contentLeaks === null) {
    console.error(`check-bundle: cannot read ${PFSA_FILE}; run npm run validate first`);
    return 2;
  }
  const missionLeaks = missionLeaksFrom(".", args.allowFixtures);
  if (missionLeaks === null) {
    console.error("check-bundle: cannot read a Watch Gym mission file; run npm run validate first");
    return 2;
  }
  const manifest = loadDenyManifest(args.manifest);
  const walked = walk(args.dist);
  const files = walked.files.map((f) => toDistFile(args.dist, f));
  const catalogFile = files.find((f) => f.path === "data/catalog.json");
  let catalog: unknown = null;
  if (catalogFile?.text) {
    try {
      catalog = JSON.parse(catalogFile.text);
    } catch {
      catalog = {};
    }
  }
  const violations = checkBundle(files, manifest, catalog, {
    leakTitles: leaks.titles,
    leakIds: leaks.ids,
    leakTexts: [...contentLeaks, ...missionLeaks],
    allowFixtures: args.allowFixtures,
  });
  for (const link of walked.links) {
    violations.push({
      rule: "symlink",
      path: relative(args.dist, link).replace(/\\/g, "/"),
      detail: "symbolic links are never shipped",
    });
  }
  if (violations.length > 0) {
    for (const v of violations) console.error(`bundle: ${v.rule}: ${v.path} (${v.detail})`);
    return 1;
  }
  console.log(`bundle ok: ${files.length} files`);
  return 0;
}

if (import.meta.main) process.exit(main(process.argv.slice(2)));

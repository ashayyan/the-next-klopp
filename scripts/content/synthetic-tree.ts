// The temp-tree helpers that shell-growth.test.ts and project-headroom.ts share (08.1-01), so the
// per-lesson growth check and the headroom projection build and measure the same way and cannot
// drift apart.
//
// The tree is a copy of the app (src, scripts, content, the research files the build reads) in an OS
// temp folder, with node_modules linked in as a junction; the builds write only there, never to the
// repo's dist folders, and the folder is removed afterwards (T-08-02). Removal unlinks the junction
// first, so it can never reach the repo's packages (T-08.1-01). Vite is spawned by path with
// process.execPath and no shell, as scripts/content/selection.test.ts does.
//
// Route bytes use the walker's method (tests/walker/perf.ts): the gzip size at level 9 of each `.js`
// file the route loads, read from the build's .vite/manifest.json as the static import closure of the
// entry, the route module and, on a lesson route, that lesson's MDX, spec and meta chunks.
//
// Erasable TypeScript only: node runs it directly.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gzipBytes } from "../../tests/walker/perf.ts";

const ROOT = process.cwd();

/** The fixture each synthetic lesson clones: it has headings, glossary terms, rules and sources. */
export const FIXTURE = "fx-pitch-tools";
/** Where the synthetic lessons go: Track 1 part A, beside the real lessons. */
export const CLONE_PARENT: readonly string[] = ["content", "tracks", "t01-the-game", "part-a"];
/** The Track 1 chapters file the synthetic chapters are appended to. */
export const CHAPTERS_FILE: readonly string[] = [
  "content",
  "tracks",
  "t01-the-game",
  "chapters.json",
];
/** The Level 1 folder the synthetic missions go into, and the mission each one copies. */
export const MISSION_PARENT: readonly string[] = ["content", "watch-gym", "level-1"];
export const MISSION_SOURCE = "wg1-city-liverpool-shot-spot";

/** What the build reads from the repo root (vite.config.ts imports scripts/, src imports docs/). */
export const COPY: readonly string[] = [
  "index.html",
  "vite.config.ts",
  "package.json",
  "vercel.json",
  "tsconfig.json",
  "src",
  "scripts",
  "schemas",
  "public",
  "content",
  "docs/DESIGN.md",
  "research/concept-map.json",
  "research/SOURCE_REGISTRY.json",
  "research/SOURCE_ALIASES.json",
  "research/roles.json",
  // The walker profiles: src/progress/walker-hooks.ts globs them, so the hooks chunk lists them.
  "tests/walker/profiles",
];

interface ManifestEntry {
  file: string;
  imports?: string[];
}

/**
 * A copy of the app in an OS temp folder, without any synthetic item yet. The temp folder is resolved
 * to its long path first: on Windows `tmpdir()` can be an 8.3 short path (`MRRIGH~1`), and Vite then
 * keys the virtual lesson-spec and lesson-meta chunks in .vite/manifest.json by a relative path, so
 * {@link routeBytes} would miss them (08.1-01).
 */
export function makeTree(prefix = "tnk-growth-"): string {
  const dir = mkdtempSync(join(realpathSync.native(tmpdir()), prefix));
  for (const rel of COPY) {
    const from = join(ROOT, ...rel.split("/"));
    if (!existsSync(from)) continue;
    const to = join(dir, ...rel.split("/"));
    mkdirSync(join(to, ".."), { recursive: true });
    cpSync(from, to, { recursive: true });
  }
  symlinkSync(join(ROOT, "node_modules"), join(dir, "node_modules"), "junction");
  return dir;
}

/** Removes a tree made by {@link makeTree}: the node_modules junction first, then the folder. */
export function removeTree(dir: string): void {
  // Unlink the node_modules junction first, so removing the tree can never reach the repo's packages.
  const link = join(dir, "node_modules");
  if (existsSync(link)) unlinkSync(link);
  rmSync(dir, { recursive: true, force: true });
}

export const cloneId = (n: number): string => `fx-growth-${String(n).padStart(2, "0")}`;

/**
 * Writes `count` shipped clones of {@link FIXTURE} into the tree's Track 1 part A. Each clone has its
 * own id and title and its own screen headings, so a per-lesson word that leaked into the shell would
 * show as growth instead of compressing away against its neighbours.
 */
export function writeClones(dir: string, count: number): void {
  const source = join(ROOT, "content", "_fixtures", FIXTURE);
  const spec = JSON.parse(readFileSync(join(source, "lesson.json"), "utf8"));
  const mdx = readFileSync(join(source, "lesson.mdx"), "utf8");
  for (let n = 1; n <= count; n++) {
    const id = cloneId(n);
    const target = join(dir, ...CLONE_PARENT, id);
    mkdirSync(target, { recursive: true });
    writeFileSync(
      join(target, "lesson.json"),
      JSON.stringify({ ...spec, id, title: `Growth clone ${n}`, status: "shipped" }),
    );
    writeFileSync(
      join(target, "lesson.mdx"),
      mdx.replace(/^## (.+)$/gm, (_line, heading: string) => `## ${heading}, take ${n} of ${id}`),
    );
  }
}

export function removeClones(dir: string, count: number): void {
  for (let n = 1; n <= count; n++) {
    rmSync(join(dir, ...CLONE_PARENT, cloneId(n)), { recursive: true, force: true });
  }
}

export const chapterId = (n: number): string => `fx-growth-chapter-${String(n).padStart(2, "0")}`;
export const missionId = (n: number): string => `wg1-fx-growth-${String(n).padStart(2, "0")}`;

/**
 * Splits `total` items into `parts` runs as evenly as possible, earlier runs one longer, and returns
 * the 1-based item numbers of each run (`spread(9, 2)` is `[[1..5], [6..9]]`). A part gets an empty
 * run when there are fewer items than parts.
 */
export function spread(total: number, parts: number): number[][] {
  const runs: number[][] = [];
  let next = 1;
  for (let p = 0; p < parts; p++) {
    const size = Math.floor(total / parts) + (p < total % parts ? 1 : 0);
    runs.push(Array.from({ length: size }, (_, i) => next + i));
    next += size;
  }
  return runs;
}

/**
 * Appends `count` chapters (ids `fx-growth-chapter-NN`) to the tree's Track 1 chapters file. The
 * existing clone lessons (`lessons` of them, written by {@link writeClones}) are spread across the
 * new chapters in order, each chapter's `end` block is copied from the Chapter 2 entry, and its
 * mission points at the first synthetic mission of that chapter when there is one, so the build
 * carries the wrap-up the way a shipped chapter does.
 */
export function writeSyntheticChapters(
  dir: string,
  count: number,
  lessons: number,
  missions = 0,
): void {
  const file = join(dir, ...CHAPTERS_FILE);
  const doc = JSON.parse(readFileSync(file, "utf8")) as {
    chapterCount: number;
    chapters: { id: string; title: string; lessons: string[]; end?: { missionId: string } }[];
  };
  const template = doc.chapters[1] ?? doc.chapters[0];
  if (!template) throw new Error("synthetic chapters: the chapters file has no chapter to copy");
  const lessonRuns = spread(lessons, count);
  const missionRuns = spread(missions, count);
  for (let n = 1; n <= count; n++) {
    const chapter = structuredClone(template);
    chapter.id = chapterId(n);
    chapter.title = `Growth chapter ${n}`;
    chapter.lessons = (lessonRuns[n - 1] ?? []).map(cloneId);
    const firstMission = missionRuns[n - 1]?.[0];
    if (chapter.end && firstMission !== undefined) chapter.end.missionId = missionId(firstMission);
    doc.chapters.push(chapter);
  }
  doc.chapterCount = Math.max(doc.chapterCount, doc.chapters.length);
  writeFileSync(file, JSON.stringify(doc));
}

/**
 * Copies the {@link MISSION_SOURCE} mission into `count` new Level 1 folders, ids
 * `wg1-fx-growth-NN`, status `shipped`. With `chapters` synthetic chapters, the missions are spread
 * across them in order (`chapterId`); with none, each keeps the source mission's chapter.
 */
export function writeSyntheticMissions(dir: string, count: number, chapters = 0): void {
  const parent = join(dir, ...MISSION_PARENT);
  const source = JSON.parse(
    readFileSync(join(ROOT, ...MISSION_PARENT, MISSION_SOURCE, "mission.json"), "utf8"),
  ) as Record<string, unknown>;
  const owner = new Map<number, string>();
  spread(count, chapters).forEach((run, i) => {
    for (const m of run) owner.set(m, chapterId(i + 1));
  });
  for (let n = 1; n <= count; n++) {
    const id = missionId(n);
    const target = join(parent, id);
    mkdirSync(target, { recursive: true });
    const mission: Record<string, unknown> = {
      ...source,
      id,
      title: `Growth mission ${n}`,
      status: "shipped",
    };
    const chapter = owner.get(n);
    if (chapter !== undefined) mission.chapterId = chapter;
    writeFileSync(join(target, "mission.json"), JSON.stringify(mission));
  }
}

/**
 * The fixtures build of the tree into its own out folder; returns that folder. Throws with Vite's
 * error output when the build fails.
 */
export function build(dir: string, name: string): string {
  const outDir = join(dir, name);
  const env: NodeJS.ProcessEnv = { ...process.env };
  for (const key of Object.keys(env)) {
    if (key === "NODE_ENV" || key === "MODE" || key.startsWith("VITEST")) delete env[key];
  }
  env.VITE_INCLUDE_FIXTURES = "1";
  const vite = join(dir, "node_modules", "vite", "bin", "vite.js");
  const result = spawnSync(
    process.execPath,
    [vite, "build", "--outDir", outDir, "--emptyOutDir", "--logLevel", "error"],
    { cwd: dir, env, shell: false, encoding: "utf8" },
  );
  if (result.status !== 0) {
    throw new Error(`vite build failed: ${result.error?.message ?? ""}${result.stderr ?? ""}`);
  }
  return outDir;
}

/** Gzip bytes of every route of a build: `/` and `/learn/<id>` for each lesson MDX it has. */
export function routeBytes(outDir: string): Map<string, number> {
  const manifest = JSON.parse(
    readFileSync(join(outDir, ".vite", "manifest.json"), "utf8"),
  ) as Record<string, ManifestEntry>;
  const sum = (keys: readonly string[]): number => {
    const files = new Set<string>();
    const stack = [...keys];
    while (stack.length > 0) {
      const entry = manifest[stack.pop() as string];
      if (!entry || files.has(entry.file)) continue;
      files.add(entry.file);
      stack.push(...(entry.imports ?? []));
    }
    let bytes = 0;
    for (const file of files) if (file.endsWith(".js")) bytes += gzipBytes(join(outDir, file));
    return bytes;
  };
  const out = new Map<string, number>();
  out.set("/", sum(["index.html", "src/routes/home.tsx"]));
  for (const key of Object.keys(manifest).filter((k) => k.endsWith("/lesson.mdx"))) {
    const id = key.split("/").at(-2) ?? "";
    out.set(
      `/learn/${id}`,
      sum([
        "index.html",
        "src/routes/learn/LessonPage.tsx",
        key,
        `virtual:tnk-lesson-spec/${id}`,
        `virtual:tnk-lesson-meta/${id}`,
      ]),
    );
  }
  return out;
}

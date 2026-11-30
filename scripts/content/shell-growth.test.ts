// The shell's per-lesson cost is O(1) (08-01, ADR 0026; 08-RESEARCH Pattern 1 step 3): two fixtures
// builds of the same tree, one with 1 synthetic shipped lesson and one with 25, and the JavaScript
// `/` and every lesson route load may grow by at most 80 B gzip per added lesson.
//
// The tree is a copy of the app (src, scripts, content, the research files the build reads) in an OS
// temp folder, with node_modules linked in as a junction; the builds write only there, never to the
// repo's dist folders, and the folder is removed afterwards (T-08-02). Vite is spawned by path with
// process.execPath and no shell, as scripts/content/selection.test.ts does.
//
// Route bytes use the walker's method (tests/walker/perf.ts): the gzip size at level 9 of each `.js`
// file the route loads, read from the build's .vite/manifest.json as the static import closure of the
// entry, the route module and, on a lesson route, that lesson's MDX, spec and meta chunks.
import { spawnSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { gzipBytes } from "../../tests/walker/perf.ts";

const ROOT = process.cwd();
/** At most this many gzip bytes per added lesson on `/` and on every lesson route. */
const GROWTH_LIMIT_BYTES = 80;
const SMALL = 1;
const LARGE = 25;
/** The fixture each synthetic lesson clones: it has headings, glossary terms, rules and sources. */
const FIXTURE = "fx-pitch-tools";
const CLONE_PARENT = ["content", "tracks", "t01-the-game", "part-a"];

/** What the build reads from the repo root (vite.config.ts imports scripts/, src imports docs/). */
const COPY: readonly string[] = [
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
];

interface ManifestEntry {
  file: string;
  imports?: string[];
}

let tree: string | null = null;

afterAll(() => {
  if (!tree) return;
  // Unlink the node_modules junction first, so removing the tree can never reach the repo's packages.
  const link = join(tree, "node_modules");
  if (existsSync(link)) unlinkSync(link);
  rmSync(tree, { recursive: true, force: true });
});

/** A copy of the app in an OS temp folder, without any synthetic lesson yet. */
function makeTree(): string {
  const dir = mkdtempSync(join(tmpdir(), "tnk-growth-"));
  tree = dir;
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

const cloneId = (n: number) => `fx-growth-${String(n).padStart(2, "0")}`;

/**
 * Writes `count` shipped clones of {@link FIXTURE} into the tree's Track 1 part A. Each clone has its
 * own id and title and its own screen headings, so a per-lesson word that leaked into the shell would
 * show as growth instead of compressing away against its neighbours.
 */
function writeClones(dir: string, count: number): void {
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

function removeClones(dir: string, count: number): void {
  for (let n = 1; n <= count; n++) {
    rmSync(join(dir, ...CLONE_PARENT, cloneId(n)), { recursive: true, force: true });
  }
}

/** The fixtures build of the tree into its own out folder; returns that folder. */
function build(dir: string, name: string): string {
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
  expect(result.status, `vite build failed: ${result.stderr}`).toBe(0);
  return outDir;
}

/** Gzip bytes of every route of a build: `/` and `/learn/<id>` for each lesson MDX it has. */
function routeBytes(outDir: string): Map<string, number> {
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

describe("shell growth per lesson (08-01, ADR 0026)", () => {
  it(`adds at most ${GROWTH_LIMIT_BYTES} B gzip per lesson to / and to every lesson route`, () => {
    const dir = makeTree();
    writeClones(dir, SMALL);
    const small = routeBytes(build(dir, "out-small"));
    removeClones(dir, SMALL);
    writeClones(dir, LARGE);
    const large = routeBytes(build(dir, "out-large"));

    expect(large.size, "every clone has its own lesson route").toBe(small.size + LARGE - SMALL);
    const added = LARGE - SMALL;
    const lines: string[] = [];
    let checked = 0;
    for (const [route, before] of small) {
      const after = large.get(route);
      expect(after, `${route} is in both builds`).toBeDefined();
      const perLesson = ((after ?? 0) - before) / added;
      lines.push(`${route}: ${before} B to ${after} B, ${perLesson.toFixed(1)} B per lesson`);
      expect(
        perLesson,
        `${route} grows by ${perLesson.toFixed(1)} B gzip per lesson`,
      ).toBeLessThanOrEqual(GROWTH_LIMIT_BYTES);
      checked += 1;
    }
    expect(checked, "/ and at least the tightest lesson route are checked").toBeGreaterThanOrEqual(
      2,
    );
    console.log(`shell growth, ${SMALL} to ${LARGE} lessons:\n${lines.join("\n")}`);
  }, 600_000);
});

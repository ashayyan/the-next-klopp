// `npm run perf:headroom` (08.1-01, RESEARCH R1): projects the JavaScript every route loads once a
// phase's lessons, chapters and missions have shipped, before any of them is authored. It copies the
// app into an OS temp folder (synthetic-tree.ts, the same tree, build and route measurement as
// shell-growth.test.ts, so the two cannot drift), adds synthetic shipped lessons, chapters and
// missions, runs the fixtures build, and prints the gzip-9 size of `/` and of the five tightest
// lesson routes. It ends with `headroom: ok` (exit 0) when `/` and every lesson route are at or
// under the limits, else `headroom: over` (exit 1). The temp tree is always removed.
//
// Two instruments, both printed:
//   static  the shell-growth method: the static import closure of each route in .vite/manifest.json.
//           Fast and browser-free, but it leaves out the chunks a route imports lazily on its first
//           screen (about 7 KB on a lesson route), so it under-reads the walker's gate.
//   walker  the gate's own method (tests/walker/perf.ts measureColdLoad): the temp build is served
//           with `vite preview` on a free walker port and each route is cold-loaded once in Chrome;
//           the sum is the gzip-9 size of every `.js` file the page loaded. Bytes are deterministic,
//           so one load per route is enough. This is the number judged against the limits.
// `--static` judges the static numbers instead and skips the browser.
//
// The default limits leave room for the phase's shared code under the walker budgets in
// tests/walker/perf-budget.json (300 KB per lesson route, 220 KB on `/` and `/tracks`), which are
// never raised (ADR 0026): 298.8 KB is 300 minus a 1.2 KB allowance, 219.0 KB is 220 minus 1.0 KB.
// Ship plans re-run it with `-- --limit-route 299.4 --limit-shell 219.4` once the shared code landed.
//
// Flags: --lessons <n> (9), --chapters <n> (2), --missions <n> (4), --limit-route <kb> (298.8),
// --limit-shell <kb> (219.0), --baseline (also measure the tree with no synthetic item), --static.
// Erasable TypeScript only: node runs it directly.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdirSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { type Browser, chromium } from "@playwright/test";
import { WALKER_PORTS } from "../../src/progress/walkerPorts.ts";
import { measureColdLoad, toKb } from "../../tests/walker/perf.ts";
import {
  build,
  makeTree,
  removeTree,
  routeBytes,
  writeClones,
  writeSyntheticChapters,
  writeSyntheticMissions,
} from "./synthetic-tree.ts";

export interface HeadroomArgs {
  lessons: number;
  chapters: number;
  missions: number;
  /** KB gzip each lesson route may reach. */
  limitRoute: number;
  /** KB gzip each shell route (`/`, `/tracks`) may reach. */
  limitShell: number;
  /** Also measure the tree with no synthetic item. */
  baseline: boolean;
  /** Judge the static closure and skip the browser. */
  static: boolean;
}

export const DEFAULTS: HeadroomArgs = {
  lessons: 9,
  chapters: 2,
  missions: 4,
  limitRoute: 298.8,
  limitShell: 219.0,
  baseline: false,
  static: false,
};

/** The routes the shell budget covers (walker.spec.ts "shell entry"); every other route is a lesson. */
export const SHELL_ROUTES: readonly string[] = ["/", "/tracks"];

const COUNT_FLAGS = { "--lessons": "lessons", "--chapters": "chapters", "--missions": "missions" };
const KB_FLAGS = { "--limit-route": "limitRoute", "--limit-shell": "limitShell" };
const SWITCHES = { "--baseline": "baseline", "--static": "static" };

/** The arguments, or an error message naming the bad flag. */
export function parseArgs(argv: readonly string[]): HeadroomArgs | { error: string } {
  const args: HeadroomArgs = { ...DEFAULTS };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    const switchKey = SWITCHES[flag as keyof typeof SWITCHES];
    if (switchKey !== undefined) {
      args[switchKey as "baseline" | "static"] = true;
      continue;
    }
    const countKey = COUNT_FLAGS[flag as keyof typeof COUNT_FLAGS];
    const kbKey = KB_FLAGS[flag as keyof typeof KB_FLAGS];
    if (countKey === undefined && kbKey === undefined) return { error: `unknown flag "${flag}"` };
    const raw = argv[i + 1];
    i += 1;
    const value = raw === undefined ? Number.NaN : Number(raw);
    if (countKey !== undefined) {
      if (!Number.isInteger(value) || value < 0) {
        return { error: `${flag} needs a whole number of 0 or more, got "${raw ?? ""}"` };
      }
      args[countKey as "lessons" | "chapters" | "missions"] = value;
    } else {
      if (!Number.isFinite(value) || value <= 0) {
        return { error: `${flag} needs a size in KB above 0, got "${raw ?? ""}"` };
      }
      args[kbKey as "limitRoute" | "limitShell"] = value;
    }
  }
  if (args.chapters > args.lessons) {
    return { error: "--chapters cannot exceed --lessons: every synthetic chapter lists a lesson" };
  }
  return args;
}

const isShell = (route: string): boolean => SHELL_ROUTES.includes(route);

/** The `n` largest lesson routes (every route but the shell routes), largest first, ties by name. */
export function tightest(routes: ReadonlyMap<string, number>, n = 5): [string, number][] {
  return [...routes]
    .filter(([route]) => !isShell(route))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n);
}

export interface Verdict {
  ok: boolean;
  /** The shell routes over their limit first, then every lesson route over its limit. */
  over: string[];
}

/** Compares the shell routes with the shell limit and every lesson route with the route limit. */
export function judge(
  routes: ReadonlyMap<string, number>,
  limits: Pick<HeadroomArgs, "limitRoute" | "limitShell">,
): Verdict {
  const over: string[] = [];
  for (const [route, bytes] of routes) {
    const limit = isShell(route) ? limits.limitShell : limits.limitRoute;
    if (toKb(bytes) > limit) over.push(route);
  }
  over.sort((a, b) => Number(isShell(b)) - Number(isShell(a)) || a.localeCompare(b));
  return { ok: over.length === 0 && routes.has("/"), over };
}

/** `route  KB` lines: the shell routes first, then the five tightest lesson routes. */
export function formatTable(routes: ReadonlyMap<string, number>): string[] {
  const rows: [string, number][] = [];
  for (const route of SHELL_ROUTES) {
    const bytes = routes.get(route);
    if (bytes !== undefined) rows.push([route, bytes]);
  }
  rows.push(...tightest(routes));
  const width = Math.max(...rows.map(([route]) => route.length), 5);
  return rows.map(([route, bytes]) => `${route.padEnd(width)}  ${toKb(bytes).toFixed(2)}`);
}

/** A walker port nobody listens on, highest first (4174, the walker's default, is tried last). */
async function freeWalkerPort(): Promise<string> {
  const ports = [...WALKER_PORTS].sort((a, b) => Number(b) - Number(a));
  for (const port of ports) {
    const free = await new Promise<boolean>((resolve) => {
      const server = createServer();
      server.once("error", () => resolve(false));
      server.listen(Number(port), "localhost", () => server.close(() => resolve(true)));
    });
    if (free) return port;
  }
  throw new Error("no free walker port (4174 to 4189)");
}

/** `vite preview` of a build in the tree, on a walker port; resolves once `/` answers. */
async function startPreview(
  dir: string,
  outDir: string,
): Promise<{ url: string; child: ChildProcess }> {
  const port = await freeWalkerPort();
  const feedback = join(dir, "walker-feedback");
  mkdirSync(feedback, { recursive: true });
  const vite = join(dir, "node_modules", "vite", "bin", "vite.js");
  const child = spawn(
    process.execPath,
    [vite, "preview", "--outDir", outDir, "--port", port, "--strictPort", "--bypass-lock"],
    { cwd: dir, env: { ...process.env, TNK_FEEDBACK_DIR: feedback }, shell: false, stdio: "pipe" },
  );
  let output = "";
  child.stdout?.on("data", (chunk) => {
    output += String(chunk);
  });
  child.stderr?.on("data", (chunk) => {
    output += String(chunk);
  });
  const url = `http://localhost:${port}`;
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`vite preview exited: ${output}`);
    try {
      if ((await fetch(`${url}/`)).ok) return { url, child };
    } catch {
      // not listening yet
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  await stopPreview(child);
  throw new Error(`vite preview did not answer on ${url} within 120 s: ${output}`);
}

function stopPreview(child: ChildProcess): Promise<void> {
  if (child.exitCode !== null) return Promise.resolve();
  return new Promise((resolve) => {
    child.once("exit", () => resolve());
    child.kill();
  });
}

/**
 * The walker's gate measurement of a served build: one cold load per route, the gzip-9 sum of the
 * `.js` files the page loaded (measureColdLoad, tests/walker/perf.ts). Four routes at a time.
 */
async function walkerBytes(
  browser: Browser,
  url: string,
  outDir: string,
  routes: readonly string[],
): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const queue = [...routes];
  const worker = async (): Promise<void> => {
    for (let route = queue.shift(); route !== undefined; route = queue.shift()) {
      const ready = isShell(route) ? "main" : "[data-lesson-step]";
      const load = await measureColdLoad(browser, `${url}${route}`, ready, outDir);
      out.set(route, load.jsBytesGzip);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return new Map([...routes].filter((r) => out.has(r)).map((r) => [r, out.get(r) as number]));
}

/** Builds the tree into `name` and measures it with the static closure and, unless `--static`, the walker. */
async function measure(
  dir: string,
  name: string,
  browser: Browser | null,
): Promise<{ statics: Map<string, number>; walker: Map<string, number> | null }> {
  const outDir = build(dir, name);
  const statics = routeBytes(outDir);
  if (!browser) return { statics, walker: null };
  const routes = [...SHELL_ROUTES, ...[...statics.keys()].filter((r) => !isShell(r))];
  const { url, child } = await startPreview(dir, outDir);
  try {
    return { statics, walker: await walkerBytes(browser, url, outDir, routes) };
  } finally {
    await stopPreview(child);
  }
}

function report(
  title: string,
  m: { statics: Map<string, number>; walker: Map<string, number> | null },
) {
  if (m.walker)
    console.log(
      `${title}, walker method (the gate), KB gzip:\n${formatTable(m.walker).join("\n")}`,
    );
  console.log(
    `${title}, static closure (shell-growth method), KB gzip:\n${formatTable(m.statics).join("\n")}`,
  );
}

export async function main(argv: readonly string[]): Promise<number> {
  const args = parseArgs(argv);
  if ("error" in args) {
    console.error(`perf:headroom: ${args.error}`);
    return 2;
  }
  let dir: string | null = null;
  let browser: Browser | null = null;
  try {
    dir = makeTree("tnk-headroom-");
    if (!args.static) {
      // The walker config's browser: the installed Chrome locally, Playwright's Chromium on CI.
      const channel = process.env.CI ? undefined : (process.env.REVIEW_CHANNEL ?? "chrome");
      browser = await chromium.launch({ channel });
    }
    if (args.baseline) {
      report("baseline (no synthetic item)", await measure(dir, "out-baseline", browser));
      console.log("");
    }
    writeClones(dir, args.lessons);
    writeSyntheticMissions(dir, args.missions, args.chapters);
    if (args.chapters > 0) writeSyntheticChapters(dir, args.chapters, args.lessons, args.missions);
    const projected = await measure(dir, "out-projected", browser);
    const title = `projected with ${args.lessons} lessons, ${args.chapters} chapters, ${args.missions} missions`;
    report(title, projected);
    const judged = projected.walker ?? projected.statics;
    const verdict = judge(judged, args);
    console.log(
      `limits: lesson route ${args.limitRoute} KB, ${SHELL_ROUTES.join(" and ")} ${args.limitShell} KB` +
        ` (judged on the ${projected.walker ? "walker" : "static"} numbers)`,
    );
    if (!verdict.ok) console.log(`over: ${verdict.over.join(", ") || "no / route measured"}`);
    console.log(`headroom: ${verdict.ok ? "ok" : "over"}`);
    return verdict.ok ? 0 : 1;
  } catch (error) {
    console.error(`perf:headroom: ${(error as Error).message}`);
    console.log("headroom: over");
    return 1;
  } finally {
    if (browser) await browser.close();
    if (dir) removeTree(dir);
  }
}

if (import.meta.main) process.exit(await main(process.argv.slice(2)));

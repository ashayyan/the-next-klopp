// The walker's performance probe (QA-03). Two kinds of number, treated differently (RESEARCH
// pitfall 9):
//   bytes    deterministic: the gzip size of every `.js` file a page loaded, read back from
//            `dist-walker/`, and of each lesson and interaction chunk named in
//            `dist-walker/.vite/manifest.json`. These are the strict gate.
//   vitals   LCP, long-task total and CLS from observers registered before navigation, the median
//            of three cold loads (a new browser context each). The limits are generous so a busy
//            machine does not flake the run.
// Interaction latency (the slowest `event` entry in the pointer pass) is warn only in Phase 5.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import type { Browser, Page } from "@playwright/test";

export interface PerfBudget {
  shellEntryKbGzip: number;
  lessonRouteKbGzip: number;
  mdxChunkKbGzip: number;
  interactionChunkKbGzip: number;
  lcpMs: number;
  longTaskTotalMs: number;
  clsBelow: number;
  interactionLatencyMs: number;
  interactionLatency: "warn" | "fail";
}

export interface ColdLoad {
  /** Largest contentful paint, ms from navigation start. */
  lcp: number;
  /** Sum of (duration - 50 ms) over long tasks, ms. */
  longTask: number;
  /** Cumulative layout shift, input-caused shifts excluded. */
  cls: number;
  /** Gzip bytes (level 9) of every `.js` file the page loaded. */
  jsBytesGzip: number;
  /** The `.js` files behind that sum, as served paths, for a failure message. */
  jsFiles: { path: string; bytes: number }[];
}

export const BUILD_DIR = "dist-walker";

export function loadBudget(): PerfBudget {
  return JSON.parse(
    readFileSync(join("tests", "walker", "perf-budget.json"), "utf8"),
  ) as PerfBudget;
}

/** Gzip size in bytes at level 9, the level `vite build` reports and the research measured at. */
export function gzipBytes(file: string): number {
  return gzipSync(readFileSync(file), { level: 9 }).length;
}

export const toKb = (bytes: number): number => bytes / 1024;

/** Median of three numbers (the middle one once sorted). */
export function medianOf3(values: readonly number[]): number {
  if (values.length !== 3) throw new Error(`medianOf3 takes 3 values, got ${values.length}`);
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[1] as number;
}

interface PerfState {
  lcp: number;
  long: number;
  cls: number;
  evt: number;
}

/**
 * Registers the observers before any page script runs (`addInitScript`), so no entry is missed.
 * `buffered: true` replays entries that happened before the observer started.
 */
export async function installPerfObservers(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __perf: PerfState };
    w.__perf = { lcp: 0, long: 0, cls: 0, evt: 0 };
    const watch = (init: PerformanceObserverInit, onEntry: (e: PerformanceEntry) => void) => {
      try {
        new PerformanceObserver((list) => {
          for (const e of list.getEntries()) onEntry(e);
        }).observe(init);
      } catch {
        // an entry type this browser does not support stays at 0
      }
    };
    watch({ type: "largest-contentful-paint", buffered: true }, (e) => {
      w.__perf.lcp = e.startTime;
    });
    watch({ type: "longtask", buffered: true }, (e) => {
      w.__perf.long += Math.max(0, e.duration - 50);
    });
    watch({ type: "layout-shift", buffered: true }, (e) => {
      const shift = e as PerformanceEntry & { hadRecentInput: boolean; value: number };
      if (!shift.hadRecentInput) w.__perf.cls += shift.value;
    });
    watch(
      { type: "event", buffered: true, durationThreshold: 16 } as PerformanceObserverInit,
      (e) => {
        w.__perf.evt = Math.max(w.__perf.evt, e.duration);
      },
    );
  });
}

/** The slowest `event` entry seen so far, ms (0 when none passed the 16 ms threshold). */
export function readInteractionLatency(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __perf?: PerfState }).__perf?.evt ?? 0);
}

/** Every `.js` file the page loaded, as its URL path. */
async function loadedScripts(page: Page): Promise<string[]> {
  const urls = await page.evaluate(() =>
    performance
      .getEntriesByType("resource")
      .map((e) => e.name)
      .filter((name) => new URL(name).pathname.endsWith(".js")),
  );
  return [...new Set(urls.map((u) => decodeURIComponent(new URL(u).pathname)))];
}

/**
 * One cold load: a new context (empty cache), observers in place before `goto`, wait until the page
 * has the route's content and the network is idle, then read the vitals and sum the gzip size of the
 * loaded `.js` files from `dist-walker/`. `url` is absolute; `ready` names what must be on screen for
 * the route to count as interactive (`[data-lesson-step]` on a lesson, `main` elsewhere). `buildDir` is
 * the folder the served build lives in (the headroom projection serves a temp build, 08.1-01).
 */
export async function measureColdLoad(
  browser: Browser,
  url: string,
  ready = "main",
  buildDir = BUILD_DIR,
): Promise<ColdLoad> {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await installPerfObservers(page);
    await page.goto(url);
    await page.locator(ready).first().waitFor({ state: "visible" });
    await page.waitForLoadState("networkidle");
    // LCP candidates keep arriving until the first input or the page is hidden; give a late font or
    // image paint a moment. Nothing is clicked before this read, so LCP is not cut short.
    await page.waitForTimeout(500);
    const perf = await page.evaluate(() => (window as unknown as { __perf: PerfState }).__perf);
    const jsFiles = (await loadedScripts(page)).map((path) => ({
      path,
      bytes: gzipBytes(join(buildDir, path)),
    }));
    return {
      lcp: perf.lcp,
      longTask: perf.long,
      cls: perf.cls,
      jsBytesGzip: jsFiles.reduce((sum, f) => sum + f.bytes, 0),
      jsFiles,
    };
  } finally {
    await context.close();
  }
}

/** Three cold loads, reduced to the medians that are measured; the byte sum is deterministic. */
export async function measureMedian(
  browser: Browser,
  url: string,
  ready = "main",
): Promise<ColdLoad & { runs: ColdLoad[] }> {
  const runs: ColdLoad[] = [];
  for (let i = 0; i < 3; i++) runs.push(await measureColdLoad(browser, url, ready));
  const [first] = runs as [ColdLoad, ColdLoad, ColdLoad];
  return {
    lcp: medianOf3(runs.map((r) => r.lcp)),
    longTask: medianOf3(runs.map((r) => r.longTask)),
    cls: medianOf3(runs.map((r) => r.cls)),
    jsBytesGzip: Math.max(...runs.map((r) => r.jsBytesGzip)),
    jsFiles: first.jsFiles,
    runs,
  };
}

interface ViteManifestEntry {
  file: string;
  src?: string;
  isDynamicEntry?: boolean;
}

/** The fixtures build's `.vite/manifest.json`: entries keyed by source file. */
export function readViteManifest(): ViteManifestEntry[] {
  const path = join(BUILD_DIR, ".vite", "manifest.json");
  const raw = JSON.parse(readFileSync(path, "utf8")) as Record<string, ViteManifestEntry>;
  return Object.entries(raw).map(([key, entry]) => ({ ...entry, src: entry.src ?? key }));
}

/** Gzip size in bytes of the chunk built from one lesson's MDX file, or null when none matches. */
export function mdxChunkBytes(lessonId: string): number | null {
  const entry = readViteManifest().find((e) => e.src?.endsWith(`/${lessonId}/lesson.mdx`));
  return entry ? gzipBytes(join(BUILD_DIR, entry.file)) : null;
}

/** Gzip size of each interaction's own chunk (the `src/interactions/` entries), by source path. */
export function interactionChunks(): { src: string; bytes: number }[] {
  return readViteManifest()
    .filter((e) => e.src?.startsWith("src/interactions/"))
    .map((e) => ({ src: e.src as string, bytes: gzipBytes(join(BUILD_DIR, e.file)) }));
}

/** A one-line, readable record of a measurement for a failure message or the test log. */
export function describeLoad(load: ColdLoad): string {
  return (
    `LCP ${Math.round(load.lcp)} ms, long tasks ${Math.round(load.longTask)} ms, ` +
    `CLS ${load.cls.toFixed(3)}, JS ${toKb(load.jsBytesGzip).toFixed(1)} KB gzip`
  );
}

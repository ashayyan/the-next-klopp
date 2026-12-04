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
//
// The tree, the clone writer, the build and the route measurement live in synthetic-tree.ts, shared
// with the headroom projection (08.1-01, scripts/content/project-headroom.ts).
import { afterAll, describe, expect, it } from "vitest";
import {
  build,
  makeTree,
  removeClones,
  removeTree,
  routeBytes,
  writeClones,
} from "./synthetic-tree.ts";

/** At most this many gzip bytes per added lesson on `/` and on every lesson route. */
const GROWTH_LIMIT_BYTES = 80;
const SMALL = 1;
const LARGE = 25;

let tree: string | null = null;

afterAll(() => {
  if (tree) removeTree(tree);
});

describe("shell growth per lesson (08-01, ADR 0026)", () => {
  it(`adds at most ${GROWTH_LIMIT_BYTES} B gzip per lesson to / and to every lesson route`, () => {
    const dir = makeTree();
    tree = dir;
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

// The pure parts of the headroom projection (08.1-01): argument parsing, the limit comparison and the
// five tightest routes. No build runs here; `npm run perf:headroom` is the end-to-end run.
import { describe, expect, it } from "vitest";
import { DEFAULTS, formatTable, judge, parseArgs, tightest } from "./project-headroom.ts";
import { spread } from "./synthetic-tree.ts";

const KB = 1024;

describe("parseArgs", () => {
  it("defaults to 9 lessons, 2 chapters, 4 missions and the 298.8 / 219.0 KB limits", () => {
    expect(parseArgs([])).toEqual({
      lessons: 9,
      chapters: 2,
      missions: 4,
      limitRoute: 298.8,
      limitShell: 219.0,
      baseline: false,
      static: false,
    });
    expect(DEFAULTS.limitRoute).toBe(298.8);
  });

  it("reads every flag, including the ship plans' limits", () => {
    expect(
      parseArgs([
        "--lessons",
        "3",
        "--chapters",
        "1",
        "--missions",
        "0",
        "--limit-route",
        "299.4",
        "--limit-shell",
        "219.4",
        "--baseline",
        "--static",
      ]),
    ).toEqual({
      lessons: 3,
      chapters: 1,
      missions: 0,
      limitRoute: 299.4,
      limitShell: 219.4,
      baseline: true,
      static: true,
    });
  });

  it("names an unknown flag, a bad count, a bad size and too many chapters", () => {
    expect(parseArgs(["--lesson", "3"])).toEqual({ error: 'unknown flag "--lesson"' });
    expect(parseArgs(["--lessons", "2.5"])).toHaveProperty("error");
    expect(parseArgs(["--missions", "-1"])).toHaveProperty("error");
    expect(parseArgs(["--limit-route"])).toHaveProperty("error");
    expect(parseArgs(["--limit-shell", "0"])).toHaveProperty("error");
    expect(parseArgs(["--lessons", "1", "--chapters", "2"])).toHaveProperty("error");
  });
});

describe("tightest", () => {
  const routes = new Map<string, number>([
    ["/", 400 * KB],
    ["/tracks", 401 * KB],
    ["/learn/a", 290 * KB],
    ["/learn/b", 298 * KB],
    ["/learn/c", 291 * KB],
    ["/learn/d", 298 * KB],
    ["/learn/e", 280 * KB],
    ["/learn/f", 299 * KB],
  ]);

  it("returns the five largest lesson routes, largest first, never `/` or `/tracks`", () => {
    expect(tightest(routes).map(([r]) => r)).toEqual([
      "/learn/f",
      "/learn/b",
      "/learn/d",
      "/learn/c",
      "/learn/a",
    ]);
  });

  it("returns fewer when there are fewer lesson routes", () => {
    expect(
      tightest(
        new Map([
          ["/", 1],
          ["/learn/a", 2],
        ]),
      ),
    ).toEqual([["/learn/a", 2]]);
  });
});

describe("judge", () => {
  const limits = { limitRoute: 298.8, limitShell: 219.0 };

  it("is ok when `/` and every lesson route are at or under their limits", () => {
    const routes = new Map([
      ["/", 219.0 * KB],
      ["/learn/a", 298.8 * KB],
      ["/learn/b", 200 * KB],
    ]);
    expect(judge(routes, limits)).toEqual({ ok: true, over: [] });
  });

  it("lists the shell routes first, then each lesson route over its limit", () => {
    const routes = new Map([
      ["/learn/z", 298.9 * KB],
      ["/tracks", 219.5 * KB],
      ["/", 219.1 * KB],
      ["/learn/a", 300 * KB],
      ["/learn/m", 298.0 * KB],
    ]);
    expect(judge(routes, limits)).toEqual({
      ok: false,
      over: ["/", "/tracks", "/learn/a", "/learn/z"],
    });
  });

  it("is never ok without a `/` measurement", () => {
    expect(judge(new Map([["/learn/a", 1]]), limits).ok).toBe(false);
  });
});

describe("formatTable", () => {
  it("prints the shell routes then the tightest lesson routes as `route  KB`", () => {
    const lines = formatTable(
      new Map([
        ["/learn/a", 298.6 * KB],
        ["/tracks", 214.2 * KB],
        ["/", 215.9 * KB],
      ]),
    );
    expect(lines).toEqual(["/         215.90", "/tracks   214.20", "/learn/a  298.60"]);
  });
});

describe("spread", () => {
  it("splits items into runs, earlier runs one longer", () => {
    expect(spread(9, 2)).toEqual([
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9],
    ]);
    expect(spread(4, 2)).toEqual([
      [1, 2],
      [3, 4],
    ]);
    expect(spread(1, 2)).toEqual([[1], []]);
    expect(spread(3, 0)).toEqual([]);
  });
});

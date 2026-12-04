// @vitest-environment node
// WR-C01: the walker hooks seed progress and freeze the clock, so they only act on a walker port.
// On any other origin (the learner's 5173 and 4173) a fixtures build ignores ?tnk-profile and ?tnk-now.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sessionClipIds, setClipIdsForWalker } from "../watch-gym/missions.ts";
import { now, setNowForWalker } from "./clock.ts";
import { applyWalkerHooks, WALKER_PORTS } from "./walker-hooks.ts";

const applyImport = vi.fn(async () => undefined);
vi.mock("./export.ts", () => ({
  parseImport: vi.fn(async () => ({ ok: true, data: {} })),
  applyImport: (...args: unknown[]) => applyImport(...(args as [])),
}));

function locationOn(port: string, search: string): Location {
  return { href: `http://localhost:${port}/${search}`, port } as Location;
}

const dataset: Record<string, string> = {};

beforeEach(() => {
  applyImport.mockClear();
  for (const key of Object.keys(dataset)) delete dataset[key];
  vi.stubGlobal("document", { documentElement: { dataset } });
  vi.stubGlobal("history", { state: null, replaceState: vi.fn() });
  vi.stubGlobal("sessionStorage", { getItem: () => null, setItem: () => undefined });
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  setNowForWalker(null);
  setClipIdsForWalker(null);
});

describe("walker hooks origin guard", () => {
  it("knows the walker, review and moved-review ports and not the learner's", () => {
    expect([...WALKER_PORTS].sort()).toEqual(
      Array.from({ length: 16 }, (_, i) => String(4174 + i)),
    );
    expect(WALKER_PORTS.has("4177")).toBe(true);
    expect(WALKER_PORTS.has("4190")).toBe(false);
    expect(WALKER_PORTS.has("5173")).toBe(false);
    expect(WALKER_PORTS.has("4173")).toBe(false);
  });

  it("does not seed or move the clock on the learner's ports, and still marks the page ready", async () => {
    setNowForWalker(null);
    for (const port of ["5173", "4173", ""]) {
      await applyWalkerHooks(locationOn(port, "?tnk-profile=fresh&tnk-now=2026-01-01T00:00:00Z"));
    }
    expect(applyImport).not.toHaveBeenCalled();
    expect(now().toISOString()).not.toMatch(/^2026-01-01/);
    expect(dataset.walkerReady).toBe("true");
  });

  it("still seeds and moves the clock on the walker port", async () => {
    await applyWalkerHooks(locationOn("4174", "?tnk-profile=fresh&tnk-now=2026-01-01T00:00:00Z"));
    expect(applyImport).toHaveBeenCalledTimes(1);
    expect(now().toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(dataset.walkerReady).toBe("true");
  });
});

describe("walker hook tnk-clips (08-31)", () => {
  it("none hides every mission from the short session, all brings the build's list back", async () => {
    const build = sessionClipIds();
    await applyWalkerHooks(locationOn("4174", "?tnk-clips=none"));
    expect(sessionClipIds()).toEqual([]);
    await applyWalkerHooks(locationOn("4174", "?tnk-clips=all"));
    expect(sessionClipIds()).toEqual(build);
  });

  it("is off on the learner's ports and ignores an invalid value", async () => {
    setClipIdsForWalker(["m1"]);
    await applyWalkerHooks(locationOn("5173", "?tnk-clips=none"));
    expect(sessionClipIds()).toEqual(["m1"]);
    await applyWalkerHooks(locationOn("4174", "?tnk-clips=maybe"));
    expect(sessionClipIds()).toEqual(["m1"]);
  });
});

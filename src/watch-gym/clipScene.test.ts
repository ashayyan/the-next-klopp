// @vitest-environment node
// IN-07: a clip file that failed to load once is fetched again on the next ask; a good one is not.
import { describe, expect, it } from "vitest";
import { type ClipSceneState, loadOnce } from "./clipScene.ts";

type Settled = Exclude<ClipSceneState, { status: "loading" }>;
const ready = { status: "ready", scene: {} } as unknown as Settled;
const failed: Settled = { status: "error" };

describe("loadOnce", () => {
  it("loads a key once and shares the request while it is cached", async () => {
    const cache = new Map<string, Promise<Settled>>();
    let loads = 0;
    const load = async () => {
      loads += 1;
      return ready;
    };
    const first = loadOnce(cache, "a", load);
    const second = loadOnce(cache, "a", load);
    expect(await first).toBe(ready);
    expect(await second).toBe(ready);
    await loadOnce(cache, "a", load);
    expect(loads).toBe(1);
  });

  it("forgets an error result, so the next ask loads again", async () => {
    const cache = new Map<string, Promise<Settled>>();
    const results = [failed, ready];
    let loads = 0;
    const load = async () => {
      const result = results[loads] ?? ready;
      loads += 1;
      return result;
    };
    expect(await loadOnce(cache, "a", load)).toBe(failed);
    // Let the cache's own handler run before the next ask.
    await Promise.resolve();
    expect(cache.has("a")).toBe(false);
    expect(await loadOnce(cache, "a", load)).toBe(ready);
    expect(loads).toBe(2);
  });

  it("keeps the other keys when one errors", async () => {
    const cache = new Map<string, Promise<Settled>>();
    await loadOnce(cache, "good", async () => ready);
    await loadOnce(cache, "bad", async () => failed);
    await Promise.resolve();
    expect([...cache.keys()]).toEqual(["good"]);
  });
});

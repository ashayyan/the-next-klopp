// @vitest-environment node
// WR-03: a second call while the first is in flight does nothing; the guard reopens afterwards.
import { describe, expect, it } from "vitest";
import { singleFlight } from "./singleFlight.ts";

function deferred() {
  let release = () => {};
  const promise = new Promise<void>((resolve) => {
    release = resolve;
  });
  return { promise, release };
}

describe("singleFlight", () => {
  it("runs the action once for a double call", async () => {
    const gate = deferred();
    let runs = 0;
    const run = singleFlight(async () => {
      runs += 1;
      await gate.promise;
    });
    const first = run();
    const second = run();
    gate.release();
    await Promise.all([first, second]);
    expect(runs).toBe(1);
  });

  it("runs again once the first call has settled", async () => {
    let runs = 0;
    const run = singleFlight(async () => {
      runs += 1;
    });
    await run();
    await run();
    expect(runs).toBe(2);
  });

  it("reopens after the action throws", async () => {
    let runs = 0;
    const run = singleFlight(async () => {
      runs += 1;
      if (runs === 1) throw new Error("refused");
    });
    await expect(run()).rejects.toThrow("refused");
    await run();
    expect(runs).toBe(2);
  });

  it("passes the arguments through", async () => {
    const seen: string[] = [];
    const run = singleFlight(async (value: string) => {
      seen.push(value);
    });
    await run("a");
    expect(seen).toEqual(["a"]);
  });
});

// "Next clip" has one rule (D-36): the first unplayed mission in curriculum order, else the least
// recently played, else nothing.
import { describe, expect, it } from "vitest";
import { nextClip } from "./select.ts";

describe("nextClip", () => {
  it("is the first mission when nothing was played", () => {
    expect(nextClip(["a", "b"], new Map())).toBe("a");
  });

  it("skips a played mission and takes the next unplayed one", () => {
    expect(nextClip(["a", "b"], new Map([["a", "2026-11-30T09:00:00.000Z"]]))).toBe("b");
  });

  it("takes the first unplayed one even when a later one was played", () => {
    expect(nextClip(["a", "b", "c"], new Map([["b", "2026-11-30T09:00:00.000Z"]]))).toBe("a");
  });

  it("is the one played longest ago when all were played", () => {
    const last = new Map([
      ["a", "2026-11-30T10:00:00.000Z"],
      ["b", "2026-11-29T10:00:00.000Z"],
    ]);
    expect(nextClip(["a", "b"], last)).toBe("b");
    expect(
      nextClip(
        ["a", "b"],
        new Map([
          ["a", "2026-11-28T10:00:00.000Z"],
          ["b", "2026-11-29T10:00:00.000Z"],
        ]),
      ),
    ).toBe("a");
  });

  it("breaks a tie by curriculum order", () => {
    const same = "2026-11-30T09:00:00.000Z";
    expect(
      nextClip(
        ["a", "b"],
        new Map([
          ["a", same],
          ["b", same],
        ]),
      ),
    ).toBe("a");
  });

  it("is null for an empty order", () => {
    expect(nextClip([], new Map())).toBeNull();
    expect(nextClip([], new Map([["a", "2026-11-30T09:00:00.000Z"]]))).toBeNull();
  });

  it("ignores played ids that are not in the order", () => {
    expect(nextClip(["a"], new Map([["z", "2026-11-30T09:00:00.000Z"]]))).toBe("a");
  });
});

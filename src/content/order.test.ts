import { describe, expect, it } from "vitest";
import { nextInStudyOrder } from "./order.ts";

const entry = (id: string, fixture = false) => ({ id, fixture });

describe("nextInStudyOrder", () => {
  const lessons = [entry("a"), entry("b"), entry("fx", true), entry("c")];

  it("returns the next lesson after the current one in the study order", () => {
    expect(nextInStudyOrder("a", ["a", "b", "c"], lessons)?.id).toBe("b");
    expect(nextInStudyOrder("b", ["a", "b", "fx", "c"], lessons)?.id).toBe("c");
  });

  it("skips fixtures and ids the build does not include", () => {
    expect(nextInStudyOrder("a", ["a", "gone", "fx", "c"], lessons)?.id).toBe("c");
  });

  it("returns null when the lesson is last", () => {
    expect(nextInStudyOrder("c", ["a", "b", "c"], lessons)).toBeNull();
  });

  it("returns null for a fixture with no non-fixture successor", () => {
    expect(nextInStudyOrder("fx", ["fx"], [entry("fx", true)])).toBeNull();
    expect(nextInStudyOrder("fx", ["a", "fx"], lessons)).toBeNull();
  });

  it("returns null for an id that is not in the order", () => {
    expect(nextInStudyOrder("zzz", ["a", "b"], lessons)).toBeNull();
  });
});

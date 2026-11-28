// @vitest-environment node
import { describe, expect, it } from "vitest";
import { devBadgeFor } from "./badges.ts";

describe("devBadgeFor", () => {
  it("labels draft, review and shippable in the dev build, and not shipped", () => {
    const opts = { dev: true, fixture: false };
    expect(devBadgeFor("draft", opts)).toBe("Draft");
    expect(devBadgeFor("review", opts)).toBe("In review");
    expect(devBadgeFor("shippable", opts)).toBe("Ready to ship");
    expect(devBadgeFor("shipped", opts)).toBeNull();
  });

  it("shows no status badge outside the dev build", () => {
    for (const status of ["draft", "review", "shippable", "shipped"] as const) {
      expect(devBadgeFor(status, { dev: false, fixture: false })).toBeNull();
    }
  });

  it("marks a fixture lesson in any build that contains it", () => {
    for (const dev of [true, false]) {
      for (const status of ["draft", "review", "shippable", "shipped"] as const) {
        expect(devBadgeFor(status, { dev, fixture: true })).toBe("Test fixture");
      }
    }
  });
});

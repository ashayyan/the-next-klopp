// @vitest-environment node
// WR-A01: queue.ts imports dayStart.ts, so dayStart.ts and overflow.ts must never import queue.ts back.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { capOf, MAX_QUEUE } from "./overflow.ts";

describe("overflow module", () => {
  it("keeps the import graph one-directional", () => {
    for (const file of ["dayStart.ts", "overflow.ts"]) {
      const text = readFileSync(new URL(`./${file}`, import.meta.url), "utf8");
      expect(text, file).not.toMatch(/from "\.\/queue\.ts"/);
    }
  });

  it("caps to a whole number from 0 to the largest queue", () => {
    expect(capOf(15.7)).toBe(15);
    expect(capOf(99)).toBe(MAX_QUEUE);
    expect(capOf(-3)).toBe(0);
    expect(capOf(Number.NaN)).toBe(0);
  });
});

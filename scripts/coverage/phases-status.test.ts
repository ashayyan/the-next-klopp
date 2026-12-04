// Drift guard: a phase marked `status: "complete"` in docs/coverage/phases.json (the source of truth
// for the What's new "phases done" count) must have a Complete row in the ROADMAP progress table.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Phase } from "./model.ts";

describe("phases.json completion", () => {
  const phases = (
    JSON.parse(readFileSync("docs/coverage/phases.json", "utf8")) as { phases: Phase[] }
  ).phases;
  const roadmap = readFileSync(".planning/ROADMAP.md", "utf8");

  it("marks a phase complete only when the ROADMAP progress table says Complete", () => {
    const complete = phases.filter((p) => p.status === "complete");
    expect(complete.length).toBeGreaterThan(0);
    for (const phase of complete) {
      const escaped = phase.number.replace(/\./g, "\\.");
      const row = new RegExp(`^\\| ${escaped}\\. [^|]*\\|[^|]*\\| Complete\\s*\\|`, "m");
      expect(
        row.test(roadmap),
        `phase ${phase.number} is marked complete but is not Complete in ROADMAP.md`,
      ).toBe(true);
    }
  });
});

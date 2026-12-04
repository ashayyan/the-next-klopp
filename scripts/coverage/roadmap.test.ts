import { describe, expect, it } from "vitest";
import type { Phase } from "./model.ts";
import { renderRoadmapBlock } from "./roadmap.ts";

const phases: Phase[] = [
  {
    number: "8",
    title: "Phase 8 (hand-written in ROADMAP.md)",
    kind: "existing",
    atom: null,
    requirements: [],
    status: "complete",
  },
  {
    number: "9",
    title: "Coverage ledger and gate",
    kind: "platform",
    atom: null,
    requirements: [],
    status: "complete",
  },
  { number: "12", title: "Screens and motion", kind: "platform", atom: null, requirements: [] },
];

describe("renderRoadmapBlock", () => {
  const block = renderRoadmapBlock(phases, [], []);

  it("leaves the hand-written phases (1 to 8.2) out of the generated block", () => {
    expect(block).not.toContain("Phase 8:");
    expect(block).not.toContain("hand-written");
  });

  it("ticks a complete phase and leaves an open one unticked", () => {
    expect(block).toContain("- [x] **Phase 9: Coverage ledger and gate**");
    expect(block).toContain("- [ ] **Phase 12: Screens and motion**");
  });

  it("makes the first generated phase depend on Phase 8.2", () => {
    expect(block).toMatch(
      /### Phase 9: Coverage ledger and gate\n\*\*Goal\*\*: .*\n\*\*Depends on\*\*: Phase 8\.2/,
    );
  });
});

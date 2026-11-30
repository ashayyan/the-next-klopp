import { describe, expect, it } from "vitest";
import { cellId } from "./answers.ts";
import { toAttemptRow } from "./attempt.ts";
import { OWN_CLIP_ID } from "./ids.ts";
import { findOwnQuestion, OWN_CLIP_QUESTIONS, ownClipQuestion } from "./questionBank.ts";

describe("own-clip question bank", () => {
  it("holds only tap-point and pick-zone questions of at most 20 words, with unique ids", () => {
    expect(OWN_CLIP_QUESTIONS.length).toBeGreaterThanOrEqual(4);
    expect(new Set(OWN_CLIP_QUESTIONS.map((q) => q.id)).size).toBe(OWN_CLIP_QUESTIONS.length);
    for (const q of OWN_CLIP_QUESTIONS) {
      expect(["tap-point", "pick-zone"]).toContain(q.kind);
      expect(q.prompt.split(/\s+/).length).toBeLessThanOrEqual(20);
      expect(q.label.length).toBeGreaterThan(0);
    }
  });

  it("gives the panel a question of the bank's kind, and falls back to the first for an unknown id", () => {
    for (const q of OWN_CLIP_QUESTIONS) {
      expect(ownClipQuestion(q).answer.kind).toBe(q.kind);
    }
    expect(findOwnQuestion("../nope").id).toBe(OWN_CLIP_QUESTIONS[0]?.id);
  });

  it("asks a zone question as the four flank rows, so the Text version lists wings", () => {
    const zone = OWN_CLIP_QUESTIONS.find((q) => q.kind === "pick-zone");
    const answer = zone ? ownClipQuestion(zone).answer : null;
    expect(answer?.kind).toBe("pick-zone");
    if (answer?.kind === "pick-zone") {
      expect(answer.cells).toContain(cellId({ col: 0, row: 0 }));
      expect(answer.cells.length).toBe(6);
    }
  });

  it("writes an ungraded attempt row with clipId own-clip and no errorM, whatever the placeholder", () => {
    for (const q of OWN_CLIP_QUESTIONS) {
      const question = ownClipQuestion(q);
      const row = toAttemptRow(
        { id: OWN_CLIP_ID, concepts: [] },
        question,
        { kind: "shown" },
        { at: "2026-12-10T06:00:00.000Z", ms: 4000 },
      );
      expect(row.correct).toBe(false);
      expect(row.itemId).toBe(q.id);
      expect(row.payload).toEqual({ clipId: "own-clip" });
      expect("choiceId" in row).toBe(false);
    }
  });
});

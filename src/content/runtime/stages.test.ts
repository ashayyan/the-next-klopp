import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LESSON_STAGES, type LessonStage } from "../../schemas/lesson.ts";
import { LESSON_LOOP_STEPS } from "../../ui/lesson/StepRail.tsx";
import { ctaLabel, isFinishScreen, RAIL_LABEL, railStepFor, screenAnnouncement } from "./stages.ts";

describe("railStepFor", () => {
  it("maps the eight spec stages onto the seven rail positions (UI-SPEC mapping table)", () => {
    const mapped = Object.fromEntries(LESSON_STAGES.map((stage) => [stage, railStepFor(stage)]));
    expect(mapped).toEqual({
      hook: "hook",
      see: "see-it",
      touch: "touch-it",
      predict: "predict",
      reveal: "predict",
      do: "do-it",
      "lock-in": "lock-it-in",
      connect: "connect-it",
    });
  });

  it("puts predict and reveal at position 4 and lock-in at position 6", () => {
    const position = (stage: LessonStage) =>
      LESSON_LOOP_STEPS.findIndex((s) => s.id === railStepFor(stage)) + 1;
    expect(position("predict")).toBe(4);
    expect(position("reveal")).toBe(4);
    expect(position("lock-in")).toBe(6);
  });

  it("uses the rail's own labels", () => {
    expect(RAIL_LABEL).toEqual(Object.fromEntries(LESSON_LOOP_STEPS.map((s) => [s.id, s.label])));
  });
});

describe("ctaLabel", () => {
  // The fixture's real step list (content/_fixtures/fx-a-goal-in-ten-actions/lesson.json).
  const fixture = JSON.parse(
    readFileSync("content/_fixtures/fx-a-goal-in-ten-actions/lesson.json", "utf8"),
  ) as { steps: { id: string; stage: LessonStage }[] };
  const steps = fixture.steps;

  it("reads Continue to {rail label} across a stage change", () => {
    expect(ctaLabel(steps, 0)).toBe("Continue to See it");
    expect(ctaLabel(steps, 2)).toBe("Continue to Predict");
    expect(ctaLabel(steps, 4)).toBe("Continue to Do it");
  });

  it("reads See the answer on a predict screen followed by its reveal", () => {
    expect(steps[3]?.id).toBe("predict-the-shooter");
    expect(ctaLabel(steps, 3)).toBe("See the answer");
  });

  it("reads Continue between two screens of the same stage", () => {
    expect(steps[6]?.stage).toBe("lock-in");
    expect(steps[7]?.stage).toBe("lock-in");
    expect(ctaLabel(steps, 6)).toBe("Continue");
  });

  it("reads Finish lesson on the last screen", () => {
    expect(ctaLabel(steps, 8)).toBe("Finish lesson");
    expect(ctaLabel([{ stage: "hook" }], 0)).toBe("Finish lesson");
  });

  it("treats a predict screen without a following reveal as a stage change", () => {
    expect(ctaLabel([{ stage: "predict" }, { stage: "do" }], 0)).toBe("Continue to Do it");
  });
});

describe("screenAnnouncement", () => {
  it("names the rail label, the screen number and the heading", () => {
    expect(screenAnnouncement("reveal", 4, 9, "Sané finishes the move")).toBe(
      "Predict, screen 5 of 9: Sané finishes the move",
    );
    expect(screenAnnouncement("hook", 0, 9, "  One goal  ")).toBe("Hook, screen 1 of 9: One goal");
  });
});

describe("isFinishScreen (WR-A-01)", () => {
  const steps = [
    { stage: "do" },
    { stage: "lock-in" },
    { stage: "lock-in" },
    { stage: "connect" },
  ] as const;

  it("is only the last screen without skip=quick", () => {
    expect(steps.map((_, i) => isFinishScreen(steps, i, false))).toEqual([
      false,
      false,
      false,
      true,
    ]);
  });

  it("with skip=quick finishes on the last lock-in screen and on any screen after it", () => {
    expect(steps.map((_, i) => isFinishScreen(steps, i, true))).toEqual([false, false, true, true]);
  });
});

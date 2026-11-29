// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { LessonStage } from "../../schemas/lesson.ts";
import { resolveSaved } from "./resume.ts";

const steps: { id: string; stage: LessonStage }[] = [
  { id: "hook-a", stage: "hook" },
  { id: "see-a", stage: "see" },
  { id: "see-b", stage: "see" },
  { id: "touch-a", stage: "touch" },
  { id: "do-a", stage: "do" },
];

describe("resolveSaved", () => {
  it("an explicit ?step= the lesson has wins, with no note", () => {
    expect(resolveSaved(steps, "touch-a", { stepId: "do-a", stage: "do" })).toEqual({
      index: 3,
      note: null,
    });
  });

  it("an explicit ?step= the lesson lacks opens screen 1 with no resume note", () => {
    expect(resolveSaved(steps, "nope", { stepId: "do-a", stage: "do" })).toEqual({
      index: 0,
      note: null,
    });
  });

  it("opens the saved screen with the resumed note", () => {
    expect(resolveSaved(steps, null, { stepId: "see-b", stage: "see" })).toEqual({
      index: 2,
      note: "resumed",
    });
  });

  it("shows no resumed note when the saved screen is screen 1", () => {
    expect(resolveSaved(steps, null, { stepId: "hook-a", stage: "hook" })).toEqual({
      index: 0,
      note: null,
    });
  });

  it("opens the first screen of the same stage when the saved screen is gone", () => {
    expect(resolveSaved(steps, null, { stepId: "see-removed", stage: "see" })).toEqual({
      index: 1,
      note: "changed-stage",
      railLabel: "See it",
    });
  });

  it("labels a predict or reveal stage with the one rail step they share", () => {
    const withReveal: { id: string; stage: LessonStage }[] = [
      { id: "hook-a", stage: "hook" },
      { id: "reveal-a", stage: "reveal" },
    ];
    expect(resolveSaved(withReveal, null, { stepId: "gone", stage: "reveal" })).toEqual({
      index: 1,
      note: "changed-stage",
      railLabel: "Predict",
    });
  });

  it("opens screen 1 with the changed note when the stage is gone too", () => {
    expect(resolveSaved(steps, null, { stepId: "gone", stage: "connect" })).toEqual({
      index: 0,
      note: "changed",
    });
    expect(resolveSaved(steps, null, { stepId: "gone" })).toEqual({ index: 0, note: "changed" });
  });

  it("opens screen 1 with no note when nothing is saved", () => {
    expect(resolveSaved(steps, null, null)).toEqual({ index: 0, note: null });
    expect(resolveSaved(steps, null, undefined)).toEqual({ index: 0, note: null });
  });

  it("opens a finished lesson at screen 1 with no note", () => {
    expect(
      resolveSaved(steps, null, {
        stepId: "do-a",
        stage: "do",
        finishedAt: "2026-11-29T10:00:00.000Z",
      }),
    ).toEqual({ index: 0, note: null });
  });
});

// @vitest-environment node
// The recap (06-15, D-38, PROG-05): heading by the learner-day gap, one cue that names the exact
// place, one easy first step, and no field that holds the number of days away.
import { describe, expect, it } from "vitest";
import type { HomeLesson, SavedLesson } from "../content/homeAction.ts";
import type { LastUnit } from "./homeSnapshot.ts";
import { type RecapInput, recap } from "./recap.ts";

const steps = [
  { id: "hook", stage: "hook" as const },
  { id: "see", stage: "see" as const },
  { id: "touch", stage: "touch" as const },
  { id: "predict", stage: "predict" as const },
  { id: "reveal", stage: "reveal" as const },
];

const lesson = (over: Partial<HomeLesson> = {}): HomeLesson => ({
  id: "pitch-tools",
  title: "Pitch tools test",
  track: "t01-the-game",
  chapter: "part-a",
  concepts: ["c"],
  prerequisites: [],
  durationMin: 6,
  status: "shipped",
  fixture: false,
  steps,
  ...over,
});

const row = (over: Partial<SavedLesson> = {}): SavedLesson => ({
  lessonId: "pitch-tools",
  stepId: "predict",
  stage: "predict",
  updatedAt: "2026-12-01T09:00:00.000Z",
  ...over,
});

const headings: Record<string, string> = { predict: "Which zone is the penalty area?" };

function input(over: Partial<RecapInput<HomeLesson>> = {}): RecapInput<HomeLesson> {
  return {
    today: "2026-12-03",
    lastStudyDay: "2026-12-01",
    lastUnit: null,
    lessons: [lesson()],
    order: ["pitch-tools"],
    progress: [row()],
    due: 0,
    headingOf: (_lessonId, stepId) => headings[stepId],
    ...over,
  };
}

const unit = (over: Partial<LastUnit> = {}): LastUnit => ({
  kind: "lesson-screen",
  day: "2026-12-01",
  ...over,
});

const finished = { finishedAt: "2026-12-01T09:20:00.000Z" };

describe("recap", () => {
  it("is null with no study day, with a study unit today, or with a study day after today", () => {
    expect(recap(input({ lastStudyDay: null }))).toBeNull();
    expect(recap(input({ lastStudyDay: "2026-12-03" }))).toBeNull();
    expect(recap(input({ lastStudyDay: "2026-12-04" }))).toBeNull();
  });

  it("is null when there is nothing to name", () => {
    expect(recap(input({ progress: [], lastUnit: null }))).toBeNull();
  });

  it("names the unfinished lesson, its rail label, screen and step heading", () => {
    const out = recap(input());
    expect(out?.heading).toBe("Picking up from last time");
    expect(out?.cue).toBe(
      "Last time: “Pitch tools test”, Predict screen 4: “Which zone is the penalty area?”.",
    );
    expect(out?.primary).toEqual({
      kind: "resume",
      label: "Resume: Pitch tools test",
      to: "/learn/pitch-tools",
    });
  });

  it("leaves the heading part out when the screen has none", () => {
    const out = recap(input({ headingOf: () => undefined }));
    expect(out?.cue).toBe("Last time: “Pitch tools test”, Predict screen 4.");
  });

  it("says Welcome back from 7 learner days and Picking up at 6", () => {
    expect(recap(input({ today: "2026-12-06" }))?.heading).toBe("Picking up from last time");
    expect(recap(input({ today: "2026-12-07" }))?.heading).toBe("Picking up from last time");
    expect(recap(input({ today: "2026-12-08" }))?.heading).toBe("Welcome back");
    expect(recap(input({ today: "2027-02-01" }))?.heading).toBe("Welcome back");
  });

  it("returns no field that holds the number of days away", () => {
    const out = recap(input({ today: "2026-12-10" }));
    expect(Object.keys(out ?? {}).sort()).toEqual(["cue", "heading", "primary"]);
    const json = JSON.stringify(out);
    expect(json).not.toMatch(/\b9\b|\bdays?\b/i);
    expect(json).not.toMatch(/missed|behind|catch up|overdue|streak|backlog/i);
  });

  it("names a finished lesson when that was the last unit", () => {
    const out = recap(
      input({
        progress: [row(finished)],
        lastUnit: unit({ lessonId: "pitch-tools", stepId: "predict" }),
      }),
    );
    expect(out?.cue).toBe("Last time: you finished “Pitch tools test”.");
  });

  it("names a finished lesson when no unit is stored and nothing is unfinished", () => {
    const out = recap(input({ progress: [row(finished)] }));
    expect(out?.cue).toBe("Last time: you finished “Pitch tools test”.");
  });

  it("names the reviews of the last unit, with singular and plural", () => {
    const many = recap(input({ lastUnit: unit({ kind: "review", count: 4 }), progress: [] }));
    expect(many?.cue).toBe("Last time: you reviewed 4 cards.");
    const one = recap(input({ lastUnit: unit({ kind: "short-session", count: 1 }), progress: [] }));
    expect(one?.cue).toBe("Last time: you reviewed 1 card.");
  });

  it("ignores a last unit from another day", () => {
    const out = recap(input({ lastUnit: unit({ kind: "review", count: 4, day: "2026-11-20" }) }));
    expect(out?.cue).toContain("Predict screen 4");
  });

  it("offers 3 review cards when cards are due and no lesson is unfinished", () => {
    const out = recap(
      input({ progress: [], lastUnit: unit({ kind: "review", count: 2 }), due: 5 }),
    );
    expect(out?.primary).toEqual({
      kind: "reviews",
      label: "Start with 3 review cards",
      to: "/review?limit=3",
    });
  });

  it("keeps Resume over reviews when a lesson is unfinished", () => {
    const out = recap(input({ lastUnit: unit({ kind: "review", count: 2 }), due: 5 }));
    expect(out?.cue).toBe("Last time: you reviewed 2 cards.");
    expect(out?.primary.kind).toBe("resume");
  });

  it("offers the next lesson when nothing is unfinished and nothing is due", () => {
    const next = lesson({ id: "next-one", title: "Next one" });
    const out = recap(
      input({
        lessons: [lesson(), next],
        order: ["pitch-tools", "next-one"],
        progress: [row(finished)],
      }),
    );
    expect(out?.primary).toEqual({
      kind: "next",
      label: "Start: Next one",
      to: "/learn/next-one",
    });
  });

  it("falls back to browsing when every lesson is finished and nothing is due", () => {
    const out = recap(input({ progress: [row(finished)] }));
    expect(out?.primary).toEqual({ kind: "browse", label: "Browse the tracks", to: "/tracks" });
  });

  it("ignores a stored lesson this build does not have", () => {
    expect(recap(input({ progress: [row({ lessonId: "gone" })] }))).toBeNull();
  });

  it("opens a lesson that changed under the saved screen at the first screen of its stage", () => {
    const out = recap(input({ progress: [row({ stepId: "removed-step", stage: "touch" })] }));
    expect(out?.cue).toContain("Touch it screen 3");
  });
});

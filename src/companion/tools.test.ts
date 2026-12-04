// @vitest-environment node
// The page side of Libero's app tools (BUD-03): the zod argument schemas equal the service's JSON
// Schemas, tool_call lines are checked, the reads answer from the store without writing and pass the
// service's own result check, actions are planned from ids this build has, and a confirmed note is
// saved like "I'm confused here".
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { ARG_SCHEMAS, TOOL_NAMES } from "../../companion/tools/defs.ts";
import { checkResult } from "../../companion/tools/results.ts";
import type { LessonSummary } from "../content/lessons.ts";
import { setNowForWalker } from "../progress/clock.ts";
import type { CardRow } from "../progress/schema.ts";
import type { ProgressStore } from "../progress/store.ts";
import { testStore } from "../progress/testing.ts";
import {
  fitAnswer,
  MAX_ANSWER_BYTES,
  parseToolCall,
  planAction,
  runRead,
  saveNote,
  TOOL_ARGS,
} from "./tools.ts";

const ORIGIN = "http://localhost:4176";
const CALL = "3f2b8c1e-4d5a-4b6c-8d7e-9f0a1b2c3d4e";

const lesson = (id: string, title: string, steps: string[], quiz: string[] = []) =>
  ({
    id,
    title,
    track: "t01-the-game",
    chapter: "part-a",
    steps: steps.map((s) => ({ id: s, stage: "see" })),
    quiz: quiz.map((q) => ({ id: q, type: "choice" })),
  }) as unknown as LessonSummary;

const available = [
  lesson("referee-team", "Who runs a match?", ["hook-who", "see-var"], ["q-var"]),
  lesson(
    "pitch-markings",
    "What do the lines on a pitch mean?",
    ["reveal-penalty-mark"],
    ["q-mark"],
  ),
];
const find = (id: string) => available.find((l) => l.id === id);

function card(lessonId: string, itemId: string, dueDay: string, skills: string[] = []): CardRow {
  return {
    cardId: `${lessonId}/${itemId}`,
    lessonId,
    itemId,
    itemType: "choice",
    track: "t01-the-game",
    chapter: "part-a",
    skills,
    modelVersion: "FSRS-6",
    dueDay,
    fsrs: {
      stability: 3,
      difficulty: 5,
      state: 2,
      scheduleStatus: "review",
      dueAt: `${dueDay}T12:00:00.000Z`,
      lastReviewAt: "2026-12-01T12:00:00.000Z",
      reps: 1,
      lapses: 0,
      scheduledDays: 3,
      learningStep: 0,
    },
  };
}

let store: ProgressStore;

beforeEach(async () => {
  setNowForWalker(new Date("2026-12-04T12:00:00.000Z"));
  store = await testStore();
});
afterEach(() => setNowForWalker(null));

describe("answers that would be too big (WR-03)", () => {
  const bytes = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;
  const notes = (n: number, text: string) =>
    Array.from({ length: n }, (_, i) => ({
      createdAt: `2026-12-04T10:00:${String(i % 60).padStart(2, "0")}.000Z`,
      text,
    }));

  it("leaves a normal answer alone, including ten long Arabic notes", () => {
    const answer = {
      status: "ok" as const,
      data: { origin: ORIGIN, notes: notes(10, "ل".repeat(1000)) },
    };
    expect(bytes(answer)).toBeGreaterThan(20_000);
    expect(fitAnswer(answer)).toBe(answer);
  });

  it("cuts the oldest items and marks it when the answer is over the limit", () => {
    const answer = {
      status: "ok" as const,
      data: { origin: ORIGIN, notes: notes(10, "x".repeat(1000)) },
    };
    const cut = fitAnswer(answer, 4000);
    expect(bytes(cut)).toBeLessThanOrEqual(4000);
    const data = (cut as unknown as { data: { notes: unknown[]; truncated?: boolean } }).data;
    expect(data.truncated).toBe(true);
    expect(data.notes.length).toBeGreaterThan(0);
    expect(data.notes.length).toBeLessThan(10);
    expect(checkResult("get_confusion_notes", cut, ORIGIN)?.status).toBe("ok");
    expect(MAX_ANSWER_BYTES).toBeLessThan(64 * 1024);
  });

  it("falls back to unavailable when nothing can fit", () => {
    const answer = { status: "ok" as const, data: { origin: ORIGIN, notes: notes(2, "x") } };
    expect(fitAnswer(answer, 10)).toEqual({ status: "unavailable" });
  });
});

describe("argument schemas", () => {
  it("are the service's JSON Schemas, tool by tool", () => {
    expect(Object.keys(TOOL_ARGS)).toEqual([...TOOL_NAMES]);
    for (const name of TOOL_NAMES) {
      const { $schema: _drop, ...schema } = z.toJSONSchema(TOOL_ARGS[name]) as Record<
        string,
        unknown
      >;
      expect(schema, name).toEqual(ARG_SCHEMAS[name]);
    }
  });
});

describe("parseToolCall", () => {
  it("checks the call id, the tool name and the arguments", () => {
    expect(
      parseToolCall({
        callId: CALL,
        name: "open_lesson",
        args: { id: "referee-team" },
        confirm: true,
      }),
    ).toEqual({ callId: CALL, name: "open_lesson", args: { id: "referee-team" }, confirm: true });
    expect(parseToolCall({ callId: "x", name: "get_progress", args: {} })).toBeNull();
    expect(parseToolCall({ callId: CALL, name: "toString", args: {} })).toBeNull();
    expect(parseToolCall({ callId: CALL, name: "delete_all", args: {} })).toBeNull();
    expect(
      parseToolCall({ callId: CALL, name: "open_lesson", args: { id: "https://evil.example" } })
        ?.args,
    ).toBeNull();
  });

  it("an action always needs a tap, whatever the line says", () => {
    expect(
      parseToolCall({ callId: CALL, name: "start_review", args: {}, confirm: false })?.confirm,
    ).toBe(true);
    expect(parseToolCall({ callId: CALL, name: "get_progress", args: {} })?.confirm).toBe(false);
  });
});

describe("reads", () => {
  it("progress: lessons of this build, last unit and study day, accepted by the service", async () => {
    await store.lessonProgress.put({
      lessonId: "referee-team",
      lessonVersion: 1,
      stepId: "see-var",
      stage: "see",
      doneStepIds: ["hook-who"],
      startedAt: "2026-12-03T17:00:00.000Z",
      updatedAt: "2026-12-03T18:00:00.000Z",
    });
    await store.lessonProgress.put({
      lessonId: "gone-lesson",
      lessonVersion: 1,
      stepId: "x",
      stage: "see",
      doneStepIds: [],
      startedAt: "2026-12-01T17:00:00.000Z",
      updatedAt: "2026-12-01T18:00:00.000Z",
    });
    await store.settings.put({
      key: "lastUnit",
      value: {
        kind: "lesson-screen",
        day: "2026-12-03",
        lessonId: "referee-team",
        stepId: "see-var",
      },
    });
    await store.studyDays.put({ day: "2026-12-03", units: 2, minutes: 10, lowEnergy: false });
    const answer = await runRead("get_progress", { store, available, origin: ORIGIN });
    expect(answer).toEqual({
      status: "ok",
      data: {
        origin: ORIGIN,
        today: expect.stringMatching(/^2026-12-0[34]$/),
        lessons: [
          {
            id: "referee-team",
            done: false,
            stepId: "see-var",
            updatedAt: "2026-12-03T18:00:00.000Z",
          },
        ],
        lastStudyDay: "2026-12-03",
        lastUnit: {
          kind: "lesson-screen",
          day: "2026-12-03",
          lessonId: "referee-team",
          stepId: "see-var",
        },
      },
    });
    expect(checkResult("get_progress", answer, ORIGIN)?.status).toBe("ok");
  });

  it("due cards: today's count under the cap and the first topics, no overdue field", async () => {
    await store.cards.bulkPut([
      card("referee-team", "q-var", "2026-12-01", ["var"]),
      card("pitch-markings", "q-mark", "2026-12-04", ["penalty-mark"]),
      card("pitch-markings", "q-later", "2026-12-20"),
      card("gone-lesson", "q", "2026-12-01"),
    ]);
    const answer = await runRead("get_due_cards", { store, available, origin: ORIGIN });
    expect(answer).toEqual({
      status: "ok",
      data: {
        origin: ORIGIN,
        today: expect.any(String),
        due: 2,
        topics: [
          { lessonId: "referee-team", skills: ["var"] },
          { lessonId: "pitch-markings", skills: ["penalty-mark"] },
        ],
      },
    });
    expect(JSON.stringify(answer)).not.toMatch(/overdue/i);
    expect(checkResult("get_due_cards", answer, ORIGIN)?.status).toBe("ok");
  });

  it("quiz answers: the newest ten quiz and review answers of this build", async () => {
    for (let i = 0; i < 12; i += 1) {
      await store.attempts.add({
        kind: "quiz",
        lessonId: "referee-team",
        itemId: "q-var",
        skills: [],
        correct: i % 3 !== 0,
        ms: 1000,
        at: `2026-12-03T10:${String(i).padStart(2, "0")}:00.000Z`,
      });
    }
    await store.attempts.add({
      kind: "predict",
      lessonId: "referee-team",
      skills: [],
      correct: true,
      ms: 10,
      at: "2026-12-03T11:00:00.000Z",
    });
    const answer = await runRead("get_quiz_results", { store, available, origin: ORIGIN });
    const data = (answer as unknown as { data: { attempts: { at: string }[] } }).data;
    expect(data.attempts).toHaveLength(10);
    expect(data.attempts[0]?.at).toBe("2026-12-03T10:11:00.000Z");
    expect(checkResult("get_quiz_results", answer, ORIGIN)?.status).toBe("ok");
  });

  it("notes: the learner's own notes, newest first, and the reads never write", async () => {
    await saveNote(
      {
        kind: "note",
        title: "Who runs a match?",
        lessonId: "referee-team",
        stepId: "see-var",
        text: "Why VAR?",
      },
      store,
    );
    const before = JSON.stringify({
      p: await store.lessonProgress.toArray(),
      s: await store.settings.toArray(),
      c: await store.cards.toArray(),
    });
    const answer = await runRead("get_confusion_notes", { store, available, origin: ORIGIN });
    expect(answer).toMatchObject({
      status: "ok",
      data: { notes: [{ lessonId: "referee-team", stepId: "see-var", text: "Why VAR?" }] },
    });
    expect(checkResult("get_confusion_notes", answer, ORIGIN)?.status).toBe("ok");
    for (const name of ["get_progress", "get_due_cards", "get_quiz_results"] as const) {
      await runRead(name, { store, available, origin: ORIGIN });
    }
    const after = JSON.stringify({
      p: await store.lessonProgress.toArray(),
      s: await store.settings.toArray(),
      c: await store.cards.toArray(),
    });
    expect(after).toBe(before);
    const [row] = await store.feedback.toArray();
    expect(row).toMatchObject({
      route: "/learn/referee-team",
      lessonId: "referee-team",
      note: "Why VAR?",
    });
  });
});

describe("actions", () => {
  const call = (name: "open_lesson" | "start_review" | "log_confusion", args: unknown) => {
    const parsed = parseToolCall({ callId: CALL, name, args });
    if (!parsed) throw new Error("bad call");
    return parsed;
  };

  it("open_lesson builds the route from a lesson this build has", () => {
    expect(
      planAction(call("open_lesson", { id: "referee-team", stepId: "see-var" }), find),
    ).toEqual({
      kind: "open",
      href: "/learn/referee-team?step=see-var",
      title: "Who runs a match?",
    });
    expect(
      planAction(call("open_lesson", { id: "referee-team", stepId: "no-such-step" }), find),
    ).toEqual({
      kind: "open",
      href: "/learn/referee-team",
      title: "Who runs a match?",
    });
    expect(planAction(call("open_lesson", { id: "made-up" }), find)).toEqual({ kind: "unknown" });
    expect(planAction(call("open_lesson", { id: "../../x" }), find)).toEqual({ kind: "unknown" });
  });

  it("start_review opens /review; log_confusion keeps the learner's words", () => {
    expect(planAction(call("start_review", {}), find)).toEqual({ kind: "review", href: "/review" });
    expect(
      planAction(call("log_confusion", { lessonId: "pitch-markings", text: "the D?" }), find),
    ).toEqual({
      kind: "note",
      title: "What do the lines on a pitch mean?",
      lessonId: "pitch-markings",
      text: "the D?",
    });
  });
});

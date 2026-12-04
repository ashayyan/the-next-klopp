// @vitest-environment node
// WR-06: when every due card is unscorable (its retrievability throws), the `/session` loader falls to
// a clip, and the clip must rotate by the stored play history exactly as Home's offer does, not start
// from the first mission every time.
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ store: null as unknown }));

vi.mock("../../progress/store.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../progress/store.ts")>()),
  getProgressStore: async () => state.store,
}));
vi.mock("../../progress/fsrs.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../progress/fsrs.ts")>()),
  retrievability: async () => {
    throw new Error("unreadable card state");
  },
}));
vi.mock("../../watch-gym/missions.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../watch-gym/missions.ts")>()),
  sessionClipIds: () => ["m1", "m2"],
  loadMissions: async () => [{ id: "m1" }, { id: "m2" }],
}));

import { lessons } from "../../content/lessons.ts";
import { setNowForWalker } from "../../progress/clock.ts";
import type { ProgressStore } from "../../progress/store.ts";
import { testStore } from "../../progress/testing.ts";
import { loader, type SessionData } from "./SessionPage.tsx";

const NOW = new Date("2026-12-10T06:00:00.000Z");

async function seed(): Promise<ProgressStore> {
  const store = await testStore();
  const lesson = lessons.find((l) => l.quiz.length > 0);
  if (!lesson) throw new Error("the build has no lesson with a quiz item");
  const itemId = lesson.quiz[0]?.id ?? "";
  await store.cards.put({
    cardId: `${lesson.id}/${itemId}`,
    lessonId: lesson.id,
    itemId,
    itemType: "choice",
    track: "t01",
    chapter: "part-a",
    skills: ["pitch-areas"],
    modelVersion: "FSRS-6",
    dueDay: "2026-12-09",
    fsrs: {
      stability: 3,
      difficulty: 5,
      state: 2,
      scheduleStatus: "review",
      dueAt: "2026-12-09T12:00:00.000Z",
      lastReviewAt: "2026-12-06T12:00:00.000Z",
      reps: 1,
      lapses: 0,
      scheduledDays: 3,
      learningStep: 0,
    },
  });
  await store.attempts.add({
    kind: "watch-gym",
    itemId: "q",
    correct: false,
    skills: [],
    ms: 0,
    at: "2026-12-09T09:00:00.000Z",
    payload: { clipId: "m1" },
  } as never);
  return store;
}

describe("session loader clip pick (WR-06)", () => {
  beforeEach(() => setNowForWalker(NOW));

  it("rotates to the unplayed clip when every due card is unscorable", async () => {
    state.store = await seed();
    const data = (await loader({
      request: new Request("http://localhost/session"),
    } as never)) as SessionData;
    expect(data.mode).toBe("clip");
    if (data.mode !== "clip") return;
    expect(data.mission.id).toBe("m2");
    expect(data.lastPlayed).toEqual({ m1: "2026-12-09T09:00:00.000Z" });
  });
});

// @vitest-environment node
// The walker profile `away-8-days` (06-13): a learner whose last study day was 2026-12-02 and who
// comes back on 2026-12-10. Seven review cards (every lock-in item of the three fixture lessons), all
// due on or before 2026-12-10, a "Reviews a day" cap of 5 (the smallest allowed, so seven due cards
// overflow by two with only real fixture items) and an unfinished fx-pitch-tools lesson at a saved
// screen. No field names the gap. `UPDATE_PROFILES=1` writes tests/walker/profiles/away-8-days.json; a
// plain run checks the committed file still equals what the app would write.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardIdOf, skillsOf } from "../answers.ts";
import { applyImport, parseImport } from "../export.ts";
import { answerCard } from "../fsrs.ts";
import { findStreakKeys, type KeyHit } from "../no-streak.ts";
import { todayQueue } from "../queue.ts";
import { type CardRow, progressExportSchema, type ReviewLogRow } from "../schema.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const LAST_STUDY_DAY = "2026-12-02";
const LAST_STUDY_AT = new Date("2026-12-02T09:00:00.000Z");
const BACK_AT = new Date("2026-12-10T12:00:00.000Z");

interface FixtureLesson {
  id: string;
  track: string;
  chapter: string;
  version: number;
  concepts: string[];
  competencies: string[];
  quiz: { id: string; type: "choice" | "tap-pitch" | "arrange-shape"; skills?: string[] }[];
}

const lessonOf = (id: string): FixtureLesson =>
  JSON.parse(readFileSync(`content/_fixtures/${id}/lesson.json`, "utf8")) as FixtureLesson;

/** The lock-in items of the three fixture lessons: two, two and three. */
const ITEMS: readonly [string, string][] = [
  ["fx-a-goal-in-ten-actions", "q-chain-length"],
  ["fx-a-goal-in-ten-actions", "q-first-pass"],
  ["fx-pitch-tools", "q-pitch-length"],
  ["fx-pitch-tools", "q-pitch-width"],
  ["fx-pitch-answers", "q-tap-penalty-mark"],
  ["fx-pitch-answers", "q-back-four"],
  ["fx-pitch-answers", "q-penalty-depth"],
];

async function dueRows(): Promise<{ cards: CardRow[]; logs: Omit<ReviewLogRow, "id">[] }> {
  const cards: CardRow[] = [];
  const logs: Omit<ReviewLogRow, "id">[] = [];
  for (const [lessonId, itemId] of ITEMS) {
    const lesson = lessonOf(lessonId);
    const item = lesson.quiz.find((q) => q.id === itemId);
    if (!item) throw new Error(`${lessonId}/${itemId} is not a quiz item`);
    const outcome = await answerCard(
      undefined,
      {
        cardId: cardIdOf(lessonId, itemId),
        lessonId,
        itemId,
        itemType: item.type,
        track: lesson.track,
        chapter: lesson.chapter,
        skills: skillsOf(
          { ...lesson, quiz: [] } as unknown as Parameters<typeof skillsOf>[0],
          item as Parameters<typeof skillsOf>[1],
        ),
      },
      true,
      LAST_STUDY_DAY,
      LAST_STUDY_AT,
    );
    cards.push(outcome.card);
    logs.push(outcome.log);
  }
  return { cards, logs };
}

/** Every key of a value, however deep, as streak-collector hits. */
function keysOf(value: unknown, where: string): KeyHit[] {
  if (Array.isArray(value)) return value.flatMap((v) => keysOf(v, where));
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, v]) => [{ key, where }, ...keysOf(v, where)]);
}

describe("walker profile away-8-days", () => {
  it("holds seven due cards, a cap of 5, an unfinished lesson and no field about the gap", async () => {
    const { cards, logs } = await dueRows();
    const profile = await buildProfile({
      settings: [{ key: "reviewCap", value: 5 }],
      lessonProgress: [
        {
          lessonId: "fx-pitch-tools",
          lessonVersion: 1,
          stepId: "predict-the-area",
          stage: "predict",
          doneStepIds: ["hook-the-grid", "see-the-pitch", "touch-the-striker"],
          startedAt: "2026-12-02T09:00:00.000Z",
          updatedAt: "2026-12-02T09:10:00.000Z",
        },
      ],
      cards,
      reviewLogs: logs.map((log) => ({ ...log })),
      studyDays: [{ day: LAST_STUDY_DAY, units: 4, minutes: 12, lowEnergy: false }],
    });
    writeOrCheckProfile("away-8-days", profile);

    expect(progressExportSchema.safeParse(profile).success).toBe(true);
    expect(cards).toHaveLength(7);
    for (const card of cards) {
      expect(card.dueDay <= "2026-12-10", `${card.cardId} due ${card.dueDay}`).toBe(true);
    }
    // Nothing in the file names the gap, a count or the days away, in a key or a value.
    expect(findStreakKeys(keysOf(profile.data.data, "away-8-days profile"))).toEqual([]);
    expect(JSON.stringify(profile)).not.toMatch(/away|absen|backlog|overdue|missed|moved|later/i);
    const days = profile.data.data.find((entry) => entry.tableName === "studyDays")?.rows;
    expect(days).toHaveLength(1);
  });

  it("imports and, on 2026-12-10, builds a queue of 5 and gives the other two a later day", async () => {
    const text = readFileSync("tests/walker/profiles/away-8-days.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    const available = [...new Set(ITEMS.map(([id]) => id))].map((id) => ({
      id,
      quiz: lessonOf(id).quiz,
    }));
    const before = await store.cards.toArray();
    const queue = await todayQueue({ now: BACK_AT, cap: 5, available, store });
    expect(queue.ids).toHaveLength(5);

    const after = await store.cards.toArray();
    const later = after.filter((c) => c.dueDay > "2026-12-10");
    expect(later).toHaveLength(2);
    for (const card of later) {
      expect(card.dueDay).toBe("2026-12-11");
      expect(card.fsrs.dueAt).toBe("2026-12-11T12:00:00.000Z");
      const was = before.find((c) => c.cardId === card.cardId) as CardRow;
      // Memory state is untouched: only the due day moved.
      expect({ ...card.fsrs, dueAt: "" }).toEqual({ ...was.fsrs, dueAt: "" });
    }
    // The stored snapshot holds the five ids and nothing else about the others.
    const stored = (await store.settings.get("queue"))?.value as { ids: string[] };
    expect(stored.ids).toHaveLength(5);
    expect(stored.ids.toSorted()).toEqual(queue.ids.toSorted());
  });
});

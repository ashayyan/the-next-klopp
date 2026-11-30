// @vitest-environment node
// The walker profile `reviews-due` (06-12): four review cards, the choice lock-in items of
// fx-a-goal-in-ten-actions and fx-pitch-tools, each first answered Good on learner day 2026-12-07 through the
// real FSRS adapter, so they are all due by 2026-12-10. Both lessons are finished that day, as a
// learner with due cards has studied them: home offers a short session only after a finished
// lesson (07-UI-REVIEW fix 3). `UPDATE_PROFILES=1` writes
// tests/walker/profiles/reviews-due.json; a plain run checks the committed file still equals what
// the app would write.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardIdOf, skillsOf } from "../answers.ts";
import { applyImport, parseImport } from "../export.ts";
import { answerCard } from "../fsrs.ts";
import { todayQueue } from "../queue.ts";
import type { CardRow, LessonProgressRow, ReviewLogRow } from "../schema.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const FIRST_DAY = "2026-12-07";
const FIRST_AT = new Date("2026-12-07T09:00:00.000Z");
/** Noon UTC is the 10th in every time zone a test machine is likely to be in. */
const REVIEW_AT = new Date("2026-12-10T12:00:00.000Z");

interface FixtureLesson {
  id: string;
  steps: { id: string; stage: LessonProgressRow["stage"] }[];
  track: string;
  chapter: string;
  version: number;
  concepts: string[];
  competencies: string[];
  quiz: { id: string; type: string; skills?: string[] }[];
}

const lessonOf = (id: string): FixtureLesson =>
  JSON.parse(readFileSync(`content/_fixtures/${id}/lesson.json`, "utf8")) as FixtureLesson;

const ITEMS: readonly [string, string][] = [
  ["fx-a-goal-in-ten-actions", "q-chain-length"],
  ["fx-a-goal-in-ten-actions", "q-first-pass"],
  ["fx-pitch-tools", "q-pitch-length"],
  ["fx-pitch-tools", "q-pitch-width"],
];

/** The finished checkpoint of a fixture lesson, finished on the first day. */
function finishedRow(id: string): LessonProgressRow {
  const lesson = lessonOf(id);
  const last = lesson.steps[lesson.steps.length - 1];
  if (!last) throw new Error(`${id} has no steps`);
  return {
    lessonId: id,
    lessonVersion: lesson.version,
    stepId: last.id,
    stage: last.stage,
    doneStepIds: lesson.steps.map((step) => step.id),
    startedAt: "2026-12-07T08:40:00.000Z",
    updatedAt: "2026-12-07T08:55:00.000Z",
    finishedAt: "2026-12-07T08:55:00.000Z",
  };
}

/** The lessons the cards come from, once each, in ITEMS order. */
const LESSON_IDS = ITEMS.map(([id]) => id).filter((id, i, all) => all.indexOf(id) === i);

async function dueRows(): Promise<{ cards: CardRow[]; logs: Omit<ReviewLogRow, "id">[] }> {
  const cards: CardRow[] = [];
  const logs: Omit<ReviewLogRow, "id">[] = [];
  for (const [lessonId, itemId] of ITEMS) {
    const lesson = lessonOf(lessonId);
    const item = lesson.quiz.find((q) => q.id === itemId);
    if (item?.type !== "choice") throw new Error(`${lessonId}/${itemId} is not a choice item`);
    const outcome = await answerCard(
      undefined,
      {
        cardId: cardIdOf(lessonId, itemId),
        lessonId,
        itemId,
        itemType: "choice",
        track: lesson.track,
        chapter: lesson.chapter,
        skills: skillsOf(
          { ...lesson, quiz: [] } as unknown as Parameters<typeof skillsOf>[0],
          item as Parameters<typeof skillsOf>[1],
        ),
      },
      true,
      FIRST_DAY,
      FIRST_AT,
    );
    cards.push(outcome.card);
    logs.push(outcome.log);
  }
  return { cards, logs };
}

describe("walker profile reviews-due", () => {
  it("holds four choice cards, all due by 2026-12-10, and their first review logs", async () => {
    const { cards, logs } = await dueRows();
    const profile = await buildProfile({
      cards,
      reviewLogs: logs.map((log) => ({ ...log })),
      lessonProgress: LESSON_IDS.map(finishedRow),
    });
    writeOrCheckProfile("reviews-due", profile);
    expect(cards).toHaveLength(4);
    for (const card of cards) {
      expect(card.dueDay <= "2026-12-10", `${card.cardId} due ${card.dueDay}`).toBe(true);
      expect(card.dueDay > FIRST_DAY).toBe(true);
    }
    expect(logs.every((log) => log.shown === false && log.learnerDay === FIRST_DAY)).toBe(true);
    expect(LESSON_IDS.map(finishedRow).every((row) => row.finishedAt !== undefined)).toBe(true);
  });

  it("imports through the real import path and builds a four-card queue that alternates lessons", async () => {
    const text = readFileSync("tests/walker/profiles/reviews-due.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    const available = LESSON_IDS.map((id) => ({ id, quiz: lessonOf(id).quiz }));
    const queue = await todayQueue({ now: REVIEW_AT, cap: 15, available, store });
    expect(queue.ids).toHaveLength(4);
    for (let i = 1; i < queue.cards.length; i += 1) {
      expect(queue.cards[i]?.lessonId).not.toBe(queue.cards[i - 1]?.lessonId);
    }
  });
});

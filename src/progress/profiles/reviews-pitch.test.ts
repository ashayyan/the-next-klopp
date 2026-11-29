// @vitest-environment node
// The walker profile `reviews-pitch` (06-13): two review cards from fx-pitch-answers, one tap-pitch
// (q-tap-penalty-mark) and one arrange-shape (q-back-four), each first answered Good on learner day
// 2026-12-07 through the real FSRS adapter, so both are due by 2026-12-10. `UPDATE_PROFILES=1`
// writes tests/walker/profiles/reviews-pitch.json; a plain run checks the committed file still
// equals what the app would write.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cardIdOf, skillsOf } from "../answers.ts";
import { applyImport, parseImport } from "../export.ts";
import { answerCard } from "../fsrs.ts";
import { todayQueue } from "../queue.ts";
import type { CardRow, ReviewLogRow } from "../schema.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const FIRST_DAY = "2026-12-07";
const FIRST_AT = new Date("2026-12-07T09:00:00.000Z");
/** Noon UTC is the 10th in every time zone a test machine is likely to be in. */
const REVIEW_AT = new Date("2026-12-10T12:00:00.000Z");
const LESSON = "fx-pitch-answers";

interface FixtureLesson {
  id: string;
  track: string;
  chapter: string;
  version: number;
  concepts: string[];
  competencies: string[];
  quiz: { id: string; type: string; skills?: string[] }[];
}

const lesson = JSON.parse(
  readFileSync(`content/_fixtures/${LESSON}/lesson.json`, "utf8"),
) as FixtureLesson;

const ITEMS: readonly [string, "tap-pitch" | "arrange-shape"][] = [
  ["q-tap-penalty-mark", "tap-pitch"],
  ["q-back-four", "arrange-shape"],
];

async function dueRows(): Promise<{ cards: CardRow[]; logs: Omit<ReviewLogRow, "id">[] }> {
  const cards: CardRow[] = [];
  const logs: Omit<ReviewLogRow, "id">[] = [];
  for (const [itemId, itemType] of ITEMS) {
    const item = lesson.quiz.find((q) => q.id === itemId);
    if (item?.type !== itemType) throw new Error(`${LESSON}/${itemId} is not a ${itemType} item`);
    const outcome = await answerCard(
      undefined,
      {
        cardId: cardIdOf(LESSON, itemId),
        lessonId: LESSON,
        itemId,
        itemType,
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

describe("walker profile reviews-pitch", () => {
  it("holds a tap-pitch card and an arrange-shape card, both due by 2026-12-10", async () => {
    const { cards, logs } = await dueRows();
    const profile = await buildProfile({ cards, reviewLogs: logs.map((log) => ({ ...log })) });
    writeOrCheckProfile("reviews-pitch", profile);
    expect(cards.map((c) => c.itemType)).toEqual(["tap-pitch", "arrange-shape"]);
    for (const card of cards) {
      expect(card.dueDay <= "2026-12-10", `${card.cardId} due ${card.dueDay}`).toBe(true);
      expect(card.dueDay > FIRST_DAY).toBe(true);
    }
    expect(logs.every((log) => log.shown === false && log.learnerDay === FIRST_DAY)).toBe(true);
  });

  it("imports through the real import path and builds a two-card queue", async () => {
    const text = readFileSync("tests/walker/profiles/reviews-pitch.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    const queue = await todayQueue({
      now: REVIEW_AT,
      cap: 15,
      available: [{ id: LESSON, quiz: lesson.quiz }],
      store,
    });
    expect(queue.cards.map((c) => c.itemType).sort()).toEqual(["arrange-shape", "tap-pitch"]);
  });
});

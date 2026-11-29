// @vitest-environment node
// The once-a-day start (06-13, PROG-02, D-28, D-39): the due cards beyond the daily cap move to later
// days before today's queue is built, with their memory state untouched, and nothing records how many
// moved or how long the learner was away.
import { describe, expect, it } from "vitest";
import { runDayStart } from "./dayStart.ts";
import { findStreakKeys, type KeyHit } from "./no-streak.ts";
import { type BuildLesson, todayQueue } from "./queue.ts";
import type { CardRow } from "./schema.ts";
import { testStore } from "./testing.ts";

const NOW = new Date("2026-12-10T12:00:00.000Z");
const TODAY = "2026-12-10";

function card(n: number): CardRow {
  const id = `q${String(n).padStart(2, "0")}`;
  return {
    cardId: `lesson-${n}/${id}`,
    lessonId: `lesson-${n}`,
    itemId: id,
    itemType: "choice",
    track: "t01",
    chapter: "part-a",
    skills: ["pitch-areas"],
    modelVersion: "FSRS-6",
    dueDay: "2026-12-05",
    fsrs: {
      stability: 3 + n / 10,
      difficulty: 5 + n / 100,
      state: 2,
      scheduleStatus: "review",
      dueAt: "2026-12-05T12:00:00.000Z",
      lastReviewAt: "2026-12-02T12:00:00.000Z",
      reps: 1 + n,
      lapses: n % 2,
      scheduledDays: 3,
      learningStep: 0,
    },
  };
}

const available = (n: number): BuildLesson[] =>
  Array.from({ length: n }, (_, i) => ({
    id: `lesson-${i}`,
    quiz: [{ id: `q${String(i).padStart(2, "0")}` }],
  }));

async function seeded(n: number) {
  const store = await testStore();
  for (let i = 0; i < n; i += 1) await store.cards.put(card(i));
  return store;
}

/** Every key of a value, however deep, as streak-collector hits. */
function keysOf(value: unknown, where: string): KeyHit[] {
  if (Array.isArray(value)) return value.flatMap((v) => keysOf(v, where));
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([key, v]) => [{ key, where }, ...keysOf(v, where)]);
}

describe("runDayStart", () => {
  it("moves the cards beyond the cap to later days, at most the cap a day", async () => {
    const store = await seeded(12);
    await runDayStart({ now: NOW, cap: 5, available: available(12), store });
    const cards = await store.cards.toArray();
    const perDay = new Map<string, number>();
    for (const c of cards) perDay.set(c.dueDay, (perDay.get(c.dueDay) ?? 0) + 1);
    expect(perDay.get("2026-12-05")).toBe(5);
    expect(perDay.get("2026-12-11")).toBe(5);
    expect(perDay.get("2026-12-12")).toBe(2);
  });

  it("changes nothing but dueDay and fsrs.dueAt (memory state byte-identical)", async () => {
    const store = await seeded(12);
    const before = new Map((await store.cards.toArray()).map((c) => [c.cardId, c]));
    await runDayStart({ now: NOW, cap: 5, available: available(12), store });
    const after = await store.cards.toArray();
    expect(after).toHaveLength(12);
    for (const row of after) {
      const was = before.get(row.cardId) as CardRow;
      const { dueAt: _now, ...fsrsNow } = row.fsrs;
      const { dueAt: _was, ...fsrsWas } = was.fsrs;
      expect(JSON.stringify(fsrsNow)).toBe(JSON.stringify(fsrsWas));
      expect(JSON.stringify({ ...row, dueDay: "", fsrs: null })).toBe(
        JSON.stringify({ ...was, dueDay: "", fsrs: null }),
      );
      expect(row.fsrs.lastReviewAt).toBe("2026-12-02T12:00:00.000Z");
    }
  });

  it("is idempotent the same day, and a no-op once the day's queue exists", async () => {
    const store = await seeded(12);
    await runDayStart({ now: NOW, cap: 5, available: available(12), store });
    const once = JSON.stringify(await store.cards.toArray());
    await runDayStart({ now: NOW, cap: 5, available: available(12), store });
    expect(JSON.stringify(await store.cards.toArray())).toBe(once);

    // After today's queue is stored, a call with a lower cap does not move anything more.
    await todayQueue({ now: NOW, cap: 5, available: available(12), store });
    await runDayStart({ now: NOW, cap: 2, available: available(12), store });
    expect(JSON.stringify(await store.cards.toArray())).toBe(once);
  });

  it("runs before the first queue build of the day, so today's queue is the cap and no more", async () => {
    const store = await seeded(12);
    const queue = await todayQueue({ now: NOW, cap: 5, available: available(12), store });
    expect(queue.ids).toHaveLength(5);
    const due = (await store.cards.toArray()).filter((c) => c.dueDay <= TODAY);
    expect(due).toHaveLength(5);
  });

  it("leaves a card of a lesson that is not in this build where it is", async () => {
    const store = await seeded(8);
    await runDayStart({ now: NOW, cap: 5, available: available(6), store });
    const cards = await store.cards.toArray();
    // Six in-build cards, five stay, one moves; the two cards outside the build are untouched.
    expect(cards.filter((c) => c.dueDay === "2026-12-11")).toHaveLength(1);
    expect(cards.filter((c) => c.dueDay === "2026-12-05")).toHaveLength(7);
  });

  it("writes nothing that names the gap, the count moved or the days away", async () => {
    const store = await seeded(12);
    const settingsBefore = await store.settings.toArray();
    const logsBefore = await store.reviewLogs.toArray();
    await runDayStart({ now: NOW, cap: 5, available: available(12), store });
    const result = await runDayStart({ now: NOW, cap: 5, available: available(12), store });
    expect(result).toBeUndefined();
    // No setting, log, attempt or study day was written by the start itself.
    expect(await store.settings.toArray()).toEqual(settingsBefore);
    expect(await store.reviewLogs.toArray()).toEqual(logsBefore);
    expect(await store.attempts.toArray()).toEqual([]);
    expect(await store.studyDays.toArray()).toEqual([]);
    const written = [...(await store.cards.toArray()), ...(await store.settings.toArray())];
    expect(findStreakKeys(keysOf(written, "day start writes"))).toEqual([]);
    expect(JSON.stringify(written)).not.toMatch(/away|gap|moved|spread|overflow/i);
  });
});

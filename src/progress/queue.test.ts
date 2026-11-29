// @vitest-environment node
// The review queue (06-12, PROG-02): which due cards, in which order, how many, and stable for the
// learner day. Pure functions on hand-made rows; todayQueue on a real store with real FSRS cards.
import { afterEach, describe, expect, it } from "vitest";
import { cardIdOf, recordReview } from "./answers.ts";
import { setNowForWalker } from "./clock.ts";
import { answerCard } from "./fsrs.ts";
import {
  type BuildLesson,
  buildQueue,
  clampLimit,
  dueToday,
  interleave,
  spreadOverflow,
  todayQueue,
} from "./queue.ts";
import type { CardRow } from "./schema.ts";
import { testStore } from "./testing.ts";

function card(id: string, lessonId: string, track = "t01", dueDay = "2026-12-10"): CardRow {
  return {
    cardId: `${lessonId}/${id}`,
    lessonId,
    itemId: id,
    itemType: "choice",
    track,
    chapter: "part-a",
    skills: [],
    modelVersion: "FSRS-6",
    dueDay,
    fsrs: {
      stability: 3,
      difficulty: 5,
      state: 2,
      scheduleStatus: "review",
      dueAt: `${dueDay}T12:00:00.000Z`,
      lastReviewAt: "2026-12-07T12:00:00.000Z",
      reps: 1,
      lapses: 0,
      scheduledDays: 3,
      learningStep: 0,
    },
  };
}

const ids = (cards: readonly CardRow[]) => cards.map((c) => c.cardId);

describe("dueToday", () => {
  it("keeps the cards due today or earlier and drops tomorrow's", () => {
    const cards = [
      card("a", "l1", "t", "2026-12-09"),
      card("b", "l1", "t", "2026-12-10"),
      card("c", "l1", "t", "2026-12-11"),
    ];
    expect(ids(dueToday(cards, "2026-12-10"))).toEqual(["l1/a", "l1/b"]);
  });
});

describe("buildQueue", () => {
  const twenty = Array.from({ length: 20 }, (_, i) =>
    card(`q${String(i).padStart(2, "0")}`, `lesson-${i}`),
  );
  // Retrievability grows with the index, so q00 is the most forgotten.
  const byIndex = (c: CardRow) => Number(c.itemId.slice(1)) / 100;

  it("takes the cap lowest-retrievability cards of 20 due cards", () => {
    const queue = buildQueue(twenty, "2026-12-10", 15, byIndex);
    expect(queue).toHaveLength(15);
    expect(new Set(ids(queue))).toEqual(new Set(ids(twenty.slice(0, 15))));
  });

  it("orders by retrievability before it interleaves, ties by due day then card id", () => {
    const cards = [
      card("b", "l1", "t", "2026-12-10"),
      card("a", "l2", "t", "2026-12-10"),
      card("c", "l3", "t", "2026-12-08"),
    ];
    const queue = buildQueue(cards, "2026-12-10", 15, () => 0.5);
    expect(ids(queue)).toEqual(["l3/c", "l1/b", "l2/a"]);
  });

  it("leaves out cards that are not due and cards whose retrievability is unreadable", () => {
    const cards = [card("a", "l1"), card("b", "l2", "t", "2026-12-11"), card("c", "l3")];
    const retr = (c: CardRow) => {
      if (c.itemId === "c") return Number.NaN;
      return 0.4;
    };
    expect(ids(buildQueue(cards, "2026-12-10", 15, retr))).toEqual(["l1/a"]);
    const throwing = () => {
      throw new Error("bad card");
    };
    expect(buildQueue(cards, "2026-12-10", 15, throwing)).toEqual([]);
  });

  it("never exceeds 30 cards even when the cap asks for more", () => {
    const many = Array.from({ length: 40 }, (_, i) => card(`m${i}`, `lesson-${i}`));
    expect(buildQueue(many, "2026-12-10", 99, () => 0.5)).toHaveLength(30);
  });
});

describe("interleave", () => {
  it("never puts two cards of one lesson together while another lesson's card remains", () => {
    const cards = [
      card("1", "A"),
      card("2", "A"),
      card("3", "A"),
      card("4", "B"),
      card("5", "B"),
      card("6", "C"),
    ];
    const out = interleave(cards);
    expect(out).toHaveLength(6);
    for (let i = 1; i < out.length; i += 1) {
      expect(out[i]?.lessonId).not.toBe(out[i - 1]?.lessonId);
    }
  });

  it("prefers a different track when one is available", () => {
    const cards = [
      card("1", "A", "t1"),
      card("2", "B", "t1"),
      card("3", "C", "t2"),
      card("4", "D", "t1"),
    ];
    // After A (t1) the first different lesson is B (t1), but C is on another track.
    expect(ids(interleave(cards)).slice(0, 2)).toEqual(["A/1", "C/3"]);
  });

  it("falls back to a different lesson on the same track", () => {
    const cards = [card("1", "A", "t1"), card("2", "A", "t1"), card("3", "B", "t1")];
    expect(ids(interleave(cards))).toEqual(["A/1", "B/3", "A/2"]);
  });

  it("leaves the order unchanged when every card is from one lesson", () => {
    const cards = [card("1", "A"), card("2", "A"), card("3", "A")];
    expect(ids(interleave(cards))).toEqual(["A/1", "A/2", "A/3"]);
  });
});

describe("spreadOverflow (06-13, D-28, D-39)", () => {
  const TODAY = "2026-12-10";
  /** Cards c00 to c39 due today; retrievability grows with the index, so c00 is the most forgotten. */
  const forty = Array.from({ length: 40 }, (_, i) =>
    card(`c${String(i).padStart(2, "0")}`, `lesson-${i}`),
  );
  const byIndex = (c: CardRow) => Number(c.itemId.slice(1)) / 100;
  const apply = (cards: CardRow[], changed: CardRow[]) =>
    cards.map((c) => changed.find((x) => x.cardId === c.cardId) ?? c);
  const perDay = (cards: readonly CardRow[]) => {
    const days = new Map<string, number>();
    for (const c of cards) days.set(c.dueDay, (days.get(c.dueDay) ?? 0) + 1);
    return days;
  };

  it("keeps the 15 most forgotten of 40 cards due today and spreads the other 25, 15 a day at most", () => {
    const changed = spreadOverflow(forty, TODAY, 15, byIndex);
    expect(changed).toHaveLength(25);
    const after = apply(forty, changed);
    const days = perDay(after);
    expect(days.get(TODAY)).toBe(15);
    expect(days.get("2026-12-11")).toBe(15);
    expect(days.get("2026-12-12")).toBe(10);
    // The cards that stay are the lowest retrievability, and the next day takes the next lowest.
    expect(new Set(ids(after.filter((c) => c.dueDay === TODAY)))).toEqual(
      new Set(ids(forty.slice(0, 15))),
    );
    expect(new Set(ids(after.filter((c) => c.dueDay === "2026-12-11")))).toEqual(
      new Set(ids(forty.slice(15, 30))),
    );
  });

  it("counts the cards already due on a later day against that day's cap", () => {
    const six = Array.from({ length: 6 }, (_, i) => card(`t${i}`, `lesson-t${i}`));
    const tomorrow = Array.from({ length: 4 }, (_, i) =>
      card(`n${i}`, `lesson-n${i}`, "t01", "2026-12-11"),
    );
    // Cap 5, six due today: one card moves, and tomorrow holds four so one more fits there.
    const changed = spreadOverflow([...six, ...tomorrow], TODAY, 5, () => 0.5);
    expect(changed).toHaveLength(1);
    expect(changed[0]?.dueDay).toBe("2026-12-11");
    // With tomorrow already at the cap the card goes to the day after.
    const full = [...six, ...tomorrow, card("n4", "lesson-n4", "t01", "2026-12-11")];
    const moved = spreadOverflow(full, TODAY, 5, () => 0.5);
    expect(moved[0]?.dueDay).toBe("2026-12-12");
  });

  it("changes nothing when it runs again the same day", () => {
    const first = spreadOverflow(forty, TODAY, 15, byIndex);
    const after = apply(forty, first);
    expect(spreadOverflow(after, TODAY, 15, byIndex)).toEqual([]);
  });

  it("changes nothing when no more than the cap is due", () => {
    expect(spreadOverflow(forty.slice(0, 15), TODAY, 15, byIndex)).toEqual([]);
  });

  it("changes only dueDay and fsrs.dueAt, to noon UTC of the new day", () => {
    const changed = spreadOverflow(forty, TODAY, 15, byIndex);
    for (const row of changed) {
      const before = forty.find((c) => c.cardId === row.cardId) as CardRow;
      expect({ ...row, dueDay: "", fsrs: { ...row.fsrs, dueAt: "" } }).toEqual({
        ...before,
        dueDay: "",
        fsrs: { ...before.fsrs, dueAt: "" },
      });
      expect(row.dueDay > TODAY).toBe(true);
      expect(row.fsrs.dueAt).toBe(`${row.dueDay}T12:00:00.000Z`);
    }
  });

  it("leaves a card whose retrievability is unreadable where it is", () => {
    const cards = [...forty.slice(0, 7), card("bad", "lesson-bad")];
    const retr = (c: CardRow) => (c.itemId === "bad" ? Number.NaN : byIndex(c));
    const changed = spreadOverflow(cards, TODAY, 5, retr);
    expect(changed.map((c) => c.itemId).toSorted()).toEqual(["c05", "c06"]);
  });
});

describe("clampLimit", () => {
  it("clamps to 1 through 30 and treats a missing or odd value as no limit", () => {
    expect(clampLimit(undefined)).toBeUndefined();
    expect(clampLimit(Number.NaN)).toBeUndefined();
    expect(clampLimit(0)).toBe(1);
    expect(clampLimit(-4)).toBe(1);
    expect(clampLimit(3.9)).toBe(3);
    expect(clampLimit(100)).toBe(30);
  });
});

describe("todayQueue", () => {
  const DAY1 = new Date("2026-12-10T12:00:00.000Z");
  const DAY2 = new Date("2026-12-11T12:00:00.000Z");

  const lessonsOf = (n: number, withItem = true): BuildLesson[] =>
    Array.from({ length: n }, (_, i) => ({
      id: `lesson-${i}`,
      quiz: withItem ? [{ id: "q1" }, { id: "q2" }] : [],
    }));

  /** Cards answered Good on 2026-12-07 through the real adapter, so they are due by the 10th. */
  async function seed(store: Awaited<ReturnType<typeof testStore>>, lessonCount: number) {
    for (let i = 0; i < lessonCount; i += 1) {
      for (const itemId of ["q1", "q2"]) {
        const lessonId = `lesson-${i}`;
        const outcome = await answerCard(
          undefined,
          {
            cardId: cardIdOf(lessonId, itemId),
            lessonId,
            itemId,
            itemType: "choice",
            track: i % 2 === 0 ? "t01" : "t02",
            chapter: "part-a",
            skills: [],
          },
          true,
          "2026-12-07",
          new Date("2026-12-07T09:00:00.000Z"),
        );
        await store.cards.put(outcome.card);
      }
    }
  }

  afterEach(() => setNowForWalker(null));

  it("builds once per learner day: a second call returns the same ids after answers", async () => {
    const store = await testStore();
    await seed(store, 4);
    const available = lessonsOf(4);
    const first = await todayQueue({ now: DAY1, cap: 5, available, store });
    expect(first.ids).toHaveLength(5);
    expect(first.answered).toEqual([]);

    setNowForWalker(DAY1);
    const answered = first.cards[0] as CardRow;
    const lesson = {
      id: answered.lessonId,
      version: 1,
      track: answered.track,
      chapter: answered.chapter,
      concepts: ["c"],
      competencies: ["m"],
      quiz: [],
    };
    const item = {
      id: answered.itemId,
      type: "choice" as const,
      question: "?",
      options: [
        { id: "a", label: "A" },
        { id: "b", label: "B" },
      ],
      answer: "a",
      explanation: "x",
    };
    await recordReview(
      { card: answered, item, lesson, correct: true, shown: false, ms: 10 },
      store,
    );

    // A later cap does not change today's queue either.
    const second = await todayQueue({ now: DAY1, cap: 10, available, store });
    expect(second.ids).toEqual(first.ids);
    expect(second.answered).toEqual([answered.cardId]);
  });

  it("builds a fresh queue on the next learner day", async () => {
    const store = await testStore();
    await seed(store, 2);
    const available = lessonsOf(2);
    const today = await todayQueue({ now: DAY1, cap: 15, available, store });
    expect(today.ids).toHaveLength(4);
    // Nothing was answered, so every card is still due the next day and the snapshot is rebuilt.
    const tomorrow = await todayQueue({ now: DAY2, cap: 2, available, store });
    expect(tomorrow.day).toBe("2026-12-11");
    expect(tomorrow.ids).toHaveLength(2);
    expect(tomorrow.answered).toEqual([]);
  });

  it("slices the snapshot to limit 3 and clamps the limit", async () => {
    const store = await testStore();
    await seed(store, 3);
    const available = lessonsOf(3);
    const all = await todayQueue({ now: DAY1, cap: 15, available, store });
    expect(all.ids).toHaveLength(6);
    expect((await todayQueue({ now: DAY1, limit: 3, available, store })).ids).toEqual(
      all.ids.slice(0, 3),
    );
    expect((await todayQueue({ now: DAY1, limit: 0, available, store })).ids).toEqual(
      all.ids.slice(0, 1),
    );
    expect((await todayQueue({ now: DAY1, limit: 500, available, store })).ids).toEqual(all.ids);
  });

  it("excludes cards whose lesson or item is not in the build before the cap is applied", async () => {
    const store = await testStore();
    await seed(store, 3);
    // lesson-0 is not in this build and lesson-1 has no q2: three cards are left.
    const available: BuildLesson[] = [
      { id: "lesson-1", quiz: [{ id: "q1" }] },
      { id: "lesson-2", quiz: [{ id: "q1" }, { id: "q2" }] },
    ];
    const queue = await todayQueue({ now: DAY1, cap: 3, available, store });
    expect(queue.ids.toSorted()).toEqual(["lesson-1/q1", "lesson-2/q1", "lesson-2/q2"]);
  });

  it("is empty, and stores nothing, when no card is due", async () => {
    const store = await testStore();
    const queue = await todayQueue({ now: DAY1, available: lessonsOf(1), store });
    expect(queue.ids).toEqual([]);
    expect(await store.settings.get("queue")).toBeUndefined();
  });

  it("returns no field that counts the cards the cap left out", async () => {
    const store = await testStore();
    await seed(store, 3);
    const queue = await todayQueue({ now: DAY1, cap: 2, available: lessonsOf(3), store });
    expect(Object.keys(queue).toSorted()).toEqual(["answered", "cards", "day", "ids"]);
    expect(queue.ids).toHaveLength(2);
    // The snapshot in storage holds the capped ids only.
    const stored = (await store.settings.get("queue"))?.value as { ids: string[] };
    expect(stored.ids).toHaveLength(2);
    expect(JSON.stringify(stored)).not.toMatch(/\b6\b/);
  });
});

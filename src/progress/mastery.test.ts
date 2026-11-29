// @vitest-environment node
// PROG-03, D-31, D-32: secure from stability 21, the spec-based ring denominator, the centre percent
// and the track badge that is stored once and never taken away.
import { describe, expect, it } from "vitest";
import {
  badgeKey,
  badgeUpdates,
  cardState,
  partCounts,
  persistBadges,
  ringPercent,
  SECURE_STABILITY_DAYS,
  trackBadges,
} from "./mastery.ts";
import type { BadgeRow } from "./progressView.ts";
import type { CardRow } from "./schema.ts";
import { testStore } from "./testing.ts";

const card = (lessonId: string, itemId: string, stability: number): CardRow => ({
  cardId: `${lessonId}/${itemId}`,
  lessonId,
  itemId,
  itemType: "choice",
  track: "t01-the-game",
  chapter: "part-a",
  skills: [],
  modelVersion: "FSRS-6",
  dueDay: "2026-12-20",
  fsrs: {
    stability,
    difficulty: 5,
    state: 2,
    scheduleStatus: "review",
    dueAt: "2026-12-20T12:00:00.000Z",
    lastReviewAt: "2026-12-10T12:00:00.000Z",
    reps: 3,
    lapses: 0,
    scheduledDays: 10,
    learningStep: 0,
  },
});

describe("cardState", () => {
  it("is secure from stability 21 days and learning below", () => {
    expect(SECURE_STABILITY_DAYS).toBe(21);
    expect(cardState(card("a", "q", 21))).toBe("secure");
    expect(cardState(card("a", "q", 60.5))).toBe("secure");
    expect(cardState(card("a", "q", 20.99))).toBe("learning");
    expect(cardState(card("a", "q", 0.4))).toBe("learning");
  });
});

describe("partCounts", () => {
  const lessons = [
    { id: "lesson-a", lockIn: ["q1", "q2", "q3"] },
    { id: "lesson-b", lockIn: ["q1", "q2"] },
  ];

  it("counts secure and learning cards over the lock-in questions of the part", () => {
    const cards = [
      card("lesson-a", "q1", 30),
      card("lesson-a", "q2", 30),
      card("lesson-b", "q1", 3),
    ];
    expect(partCounts(lessons, cards)).toEqual({ s: 2, l: 1, c: 5 });
  });

  it("gives zero cards and the spec denominator for a part with no cards", () => {
    expect(partCounts(lessons, [])).toEqual({ s: 0, l: 0, c: 5 });
  });

  it("ignores a card of another lesson or an item the lesson no longer asks", () => {
    const cards = [
      card("other", "q1", 30),
      card("lesson-a", "retired", 30),
      card("lesson-a", "q1", 30),
    ];
    expect(partCounts(lessons, cards)).toEqual({ s: 1, l: 0, c: 5 });
  });

  it("counts a question once however often its id repeats", () => {
    expect(partCounts([{ id: "x", lockIn: ["q", "q"] }], [])).toEqual({ s: 0, l: 0, c: 1 });
  });

  it("does not shrink when time passes: only stability decides, not the due day", () => {
    const secure = card("lesson-a", "q1", 40);
    const overdue = { ...secure, dueDay: "2026-01-01" };
    expect(partCounts(lessons, [overdue])).toEqual(partCounts(lessons, [secure]));
  });
});

describe("ringPercent", () => {
  it("rounds down, shows at least 1 for any secure card and 100 only when all are secure", () => {
    expect(ringPercent(0, 5)).toBe(0);
    expect(ringPercent(1, 300)).toBe(1);
    expect(ringPercent(299, 300)).toBe(99);
    expect(ringPercent(5, 5)).toBe(100);
    expect(ringPercent(2, 3)).toBe(66);
    expect(ringPercent(1, 3)).toBe(33);
  });

  it("is 0 for a part with no questions", () => {
    expect(ringPercent(0, 0)).toBe(0);
    expect(ringPercent(3, 0)).toBe(0);
  });
});

describe("trackBadges", () => {
  const AT = new Date("2026-12-10T06:00:00.000Z");
  const group = { id: "t01-the-game", lessonIds: ["l1", "l2"] };
  const stored: BadgeRow = {
    key: badgeKey("t01-the-game"),
    value: { earnedAt: "2026-12-01T06:00:00.000Z", lessonIds: ["l1", "l2"] },
  };

  it("earns the badge once every lesson of the track is finished, with the lesson ids", () => {
    const [badge] = trackBadges([group], new Set(["l1", "l2"]), [], AT);
    expect(badge).toMatchObject({ earned: true, finished: 2, total: 2, newCount: 0 });
    expect(badgeUpdates([badge as NonNullable<typeof badge>])).toEqual([
      { key: "badge:t01-the-game", value: { earnedAt: AT.toISOString(), lessonIds: ["l1", "l2"] } },
    ]);
  });

  it("earns nothing for an unfinished track", () => {
    const [badge] = trackBadges([group], new Set(["l1"]), [], AT);
    expect(badge).toMatchObject({ earned: false, finished: 1, total: 2, newCount: 0 });
    expect(badge?.update).toBeUndefined();
  });

  it("earns nothing for a track with no lesson", () => {
    const [badge] = trackBadges([{ id: "t02", lessonIds: [] }], new Set(), [], AT);
    expect(badge?.earned).toBe(false);
  });

  it("keeps a stored badge and reports a lesson shipped later as new", () => {
    const grown = { ...group, lessonIds: ["l1", "l2", "l3"] };
    const [badge] = trackBadges([grown], new Set(["l1", "l2"]), [stored], AT);
    expect(badge).toMatchObject({ earned: true, newCount: 1, finished: 2, total: 3 });
    expect(badge?.update).toBeUndefined();
  });

  it("never takes a stored badge away, even when nothing is finished any more", () => {
    const [badge] = trackBadges([group], new Set(), [stored], AT);
    expect(badge?.earned).toBe(true);
    const [gone] = trackBadges([{ id: "t01-the-game", lessonIds: [] }], new Set(), [stored], AT);
    expect(gone?.earned).toBe(true);
  });

  it("stops calling a new lesson new once the learner has finished it", () => {
    const grown = { ...group, lessonIds: ["l1", "l2", "l3", "l4"] };
    const [badge] = trackBadges([grown], new Set(["l1", "l2", "l3"]), [stored], AT);
    expect(badge?.newCount).toBe(1);
  });
});

describe("persistBadges", () => {
  it("stores a badge once and never replaces a stored one", async () => {
    const store = await testStore();
    const first: BadgeRow = {
      key: "badge:fixtures",
      value: { earnedAt: "2026-12-01T06:00:00.000Z", lessonIds: ["a"] },
    };
    const later: BadgeRow = {
      key: "badge:fixtures",
      value: { earnedAt: "2026-12-09T06:00:00.000Z", lessonIds: ["a", "b"] },
    };
    expect(await persistBadges([first], store)).toBe(true);
    expect(await persistBadges([later], store)).toBe(true);
    expect((await store.settings.get("badge:fixtures"))?.value).toEqual(first.value);
    expect(await persistBadges([], store)).toBe(true);
  });
});

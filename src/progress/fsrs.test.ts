// @vitest-environment node
// The adapter against the real ts-fsrs 6.0.1 (no mock): FSRS-6 is selected, dates round-trip through
// JSON, a clock that went back does not throw, and every date is in learner-day space.
import { describe, expect, it } from "vitest";
import { daysBetween } from "./days.ts";
import {
  answerCard,
  type CardIdentity,
  dueDayOf,
  getScheduler,
  MODEL_VERSION,
  retrievability,
} from "./fsrs.ts";
import { cardRowSchema, reviewLogRowSchema } from "./schema.ts";

const identity: CardIdentity = {
  cardId: "lesson-a/q-one",
  lessonId: "lesson-a",
  itemId: "q-one",
  itemType: "choice",
  track: "t01-the-game",
  chapter: "part-a",
  skills: ["offside"],
};

const DAY = "2026-12-10";
const at = (iso: string) => new Date(iso);

describe("answerCard", () => {
  it("selects FSRS-6 explicitly and stores the model version on the card and the log", async () => {
    const { card, log } = await answerCard(undefined, identity, true, DAY, at("2026-12-10T20:00Z"));
    expect(MODEL_VERSION).toBe("FSRS-6");
    expect(card.modelVersion).toBe("FSRS-6");
    expect(log.modelVersion).toBe("FSRS-6");
    // The scheduler is the FSRS-6 model: 21 weights, whole-day intervals.
    const scheduler = await getScheduler();
    expect(scheduler.model.config.weights).toHaveLength(21);
    // Stored rows pass the strict row schemas, so an export of them re-imports.
    expect(cardRowSchema.parse(card)).toEqual(card);
    expect(reviewLogRowSchema.parse(log)).toEqual(log);
  });

  it("a new card answered right is due in 3 whole days, wrong in 1 (no learning steps)", async () => {
    const good = await answerCard(undefined, identity, true, DAY, at("2026-12-10T20:00Z"));
    const again = await answerCard(undefined, identity, false, DAY, at("2026-12-10T20:00Z"));
    expect(daysBetween(DAY, good.card.dueDay)).toBe(3);
    expect(daysBetween(DAY, again.card.dueDay)).toBe(1);
    expect(good.log.rating).toBe(3);
    expect(again.log.rating).toBe(1);
    expect(good.card.fsrs.scheduledDays).toBe(3);
    expect(again.card.fsrs.scheduledDays).toBe(1);
  });

  it("stores ISO strings and a due day equal to the date of dueAt (noon UTC of the day)", async () => {
    const { card } = await answerCard(undefined, identity, true, DAY, at("2026-12-10T20:00Z"));
    expect(card.fsrs.dueAt).toBe("2026-12-13T12:00:00.000Z");
    expect(card.fsrs.lastReviewAt).toBe("2026-12-10T12:00:00.000Z");
    expect(card.dueDay).toBe("2026-12-13");
    expect(dueDayOf(new Date(card.fsrs.dueAt))).toBe(card.dueDay);
  });

  it("keeps the real instant in the log and the learner day beside it", async () => {
    const { log } = await answerCard(undefined, identity, true, DAY, at("2026-12-11T00:30:00Z"));
    expect(log.reviewedAt).toBe("2026-12-11T00:30:00.000Z");
    expect(log.learnerDay).toBe(DAY);
  });

  it("reviews a card again after a JSON round trip (Pitfall 1)", async () => {
    const first = await answerCard(undefined, identity, true, DAY, at("2026-12-10T20:00Z"));
    const stored = JSON.parse(JSON.stringify(first.card));
    const second = await answerCard(
      stored,
      identity,
      true,
      first.card.dueDay,
      at("2026-12-13T09:00Z"),
    );
    expect(second.card.fsrs.reps).toBe(2);
    expect(second.card.fsrs.stability).toBeGreaterThan(first.card.fsrs.stability);
    expect(daysBetween(first.card.dueDay, second.card.dueDay)).toBeGreaterThan(3);
    // The log holds the state before the review.
    expect(second.log.revlog.lastReviewAt).toBe(first.card.fsrs.lastReviewAt);
  });

  it("a wrong answer on a later review counts a lapse and shortens the interval", async () => {
    const first = await answerCard(undefined, identity, true, DAY, at("2026-12-10T20:00Z"));
    const lapse = await answerCard(
      first.card,
      identity,
      false,
      first.card.dueDay,
      at("2026-12-13T09:00Z"),
    );
    expect(lapse.card.fsrs.lapses).toBe(1);
    expect(daysBetween(first.card.dueDay, lapse.card.dueDay)).toBe(1);
  });

  it("does not throw when the day is earlier than the last review (clamped, Pitfall 3)", async () => {
    const first = await answerCard(undefined, identity, true, DAY, at("2026-12-10T20:00Z"));
    const back = await answerCard(
      first.card,
      identity,
      true,
      "2026-12-05",
      at("2026-12-05T09:00Z"),
    );
    expect(back.card.fsrs.reps).toBe(2);
    // The review counts for the last-review day, so the card is never due before it.
    expect(back.card.dueDay >= DAY).toBe(true);
  });

  it("two reviews hours apart in one learner day are the same day (elapsed 0)", async () => {
    const first = await answerCard(undefined, identity, true, DAY, at("2026-12-10T20:30Z"));
    const same = await answerCard(first.card, identity, true, DAY, at("2026-12-11T00:30Z"));
    expect(same.log.learnerDay).toBe(DAY);
    // Reviewed the same learner day: stability does not grow (a same-day review).
    expect(same.card.fsrs.stability).toBe(first.card.fsrs.stability);
  });
});

describe("retrievability", () => {
  it("is near 1 on the review day and falls to about the retention target when due", async () => {
    const { card } = await answerCard(undefined, identity, true, DAY, at("2026-12-10T20:00Z"));
    expect(await retrievability(card, DAY)).toBeCloseTo(1, 1);
    const due = await retrievability(card, card.dueDay);
    expect(due).toBeGreaterThan(0.85);
    expect(due).toBeLessThan(0.95);
  });
});

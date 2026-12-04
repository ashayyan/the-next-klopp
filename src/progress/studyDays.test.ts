// @vitest-environment node
// PROG-03, D-33: the two day figures. A day is a row with at least one unit; the month is the learner
// month (04:00 rollover), so the 1st at 03:30 still belongs to the previous month.
import { describe, expect, it } from "vitest";
import { dayKey } from "./days.ts";
import type { StudyDayRow } from "./schema.ts";
import {
  countStudyDays,
  daysThisMonth,
  daysTotal,
  readStudyDayCounts,
  recordStudyUnit,
  unitMinutes,
  wholeMs,
} from "./studyDays.ts";
import { testStore } from "./testing.ts";

const row = (day: string, units = 1): StudyDayRow => ({ day, units, minutes: 0, lowEnergy: false });

describe("daysThisMonth and daysTotal", () => {
  const rows = [
    row("2026-11-29"),
    row("2026-12-01"),
    row("2026-12-03", 4),
    row("2026-12-09"),
    row("2026-12-05", 0),
  ];

  it("counts the rows of today's month, and all rows for the total", () => {
    expect(daysThisMonth(rows, "2026-12-10")).toBe(3);
    expect(daysTotal(rows)).toBe(4);
    expect(daysThisMonth(rows, "2026-11-30")).toBe(1);
    expect(countStudyDays(rows, "2026-12-10")).toEqual({ thisMonth: 3, total: 4 });
  });

  it("does not count a row with no units", () => {
    expect(daysThisMonth([row("2026-12-05", 0)], "2026-12-10")).toBe(0);
    expect(daysTotal([row("2026-12-05", 0)])).toBe(0);
  });

  it("counts nothing for no rows", () => {
    expect(countStudyDays([], "2026-12-10")).toEqual({ thisMonth: 0, total: 0 });
  });

  it("puts the 1st of the month at 03:30 in the previous month (04:00 rollover)", () => {
    const early = dayKey(new Date("2026-12-01T03:30:00"), undefined);
    expect(early).toBe("2026-11-30");
    expect(daysThisMonth(rows, early)).toBe(1);
    const later = dayKey(new Date("2026-12-01T04:30:00"), undefined);
    expect(later).toBe("2026-12-01");
    expect(daysThisMonth(rows, later)).toBe(3);
  });

  it("starts the next month at 0 while the total keeps growing", () => {
    expect(daysThisMonth(rows, "2027-01-02")).toBe(0);
    expect(daysTotal(rows)).toBe(4);
  });
});

describe("readStudyDayCounts", () => {
  it("reads both figures from the store, as of the progress clock", async () => {
    const store = await testStore();
    expect(await readStudyDayCounts(store)).toEqual({ thisMonth: 0, total: 0 });
    await store.studyDays.put(row("2020-01-01"));
    const counts = await readStudyDayCounts(store);
    expect(counts.total).toBe(1);
  });

  it("returns zeros when the store throws", async () => {
    const store = await testStore();
    store.studyDays.toArray = () => Promise.reject(new Error("closed"));
    expect(await readStudyDayCounts(store)).toEqual({ thisMonth: 0, total: 0 });
  });
});

describe("a placement unit", () => {
  it("counts the day as one unit and is remembered as the last unit", async () => {
    const store = await testStore();
    await recordStudyUnit("placement", 4000, store);
    const days = await store.studyDays.toArray();
    expect(days).toHaveLength(1);
    expect(days[0]).toMatchObject({ units: 1, lowEnergy: false });
    expect((await store.settings.get("lastUnit"))?.value).toMatchObject({ kind: "placement" });
  });
});

describe("a Watch Gym clip and a chapter wrap-up (08-05, D-23)", () => {
  it("a watch-gym unit counts the day as one unit and is the last unit, with no card", async () => {
    const store = await testStore();
    await recordStudyUnit("watch-gym", 45_000, store);
    const days = await store.studyDays.toArray();
    expect(days).toHaveLength(1);
    expect(days[0]).toMatchObject({ units: 1, lowEnergy: false });
    expect((await store.settings.get("lastUnit"))?.value).toMatchObject({ kind: "watch-gym" });
    expect(await store.cards.count()).toBe(0);
  });

  it("a chapter-end unit adds to the same day and replaces the last unit", async () => {
    const store = await testStore();
    await recordStudyUnit("watch-gym", 45_000, store);
    await recordStudyUnit("chapter-end", 20_000, store);
    const days = await store.studyDays.toArray();
    expect(days).toHaveLength(1);
    expect(days[0]?.units).toBe(2);
    expect((await store.settings.get("lastUnit"))?.value).toMatchObject({ kind: "chapter-end" });
    expect(await store.cards.count()).toBe(0);
  });
});

describe("wholeMs (WR-A03)", () => {
  it("reads NaN, Infinity and negatives as 0 and rounds the rest", () => {
    expect(wholeMs(Number.NaN)).toBe(0);
    expect(wholeMs(Number.POSITIVE_INFINITY)).toBe(0);
    expect(wholeMs(-5)).toBe(0);
    expect(wholeMs(1234.6)).toBe(1235);
    expect(unitMinutes(Number.NaN)).toBe(0);
  });
});

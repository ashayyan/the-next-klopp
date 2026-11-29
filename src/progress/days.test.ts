// @vitest-environment node
import { describe, expect, it } from "vitest";
import { dayKey, daysBetween, learnerDayDate, monthKey } from "./days.ts";

const RIYADH = "Asia/Riyadh";

describe("dayKey (D-08: the local date with a 04:00 rollover)", () => {
  it("keeps 23:30 and 03:30 the next calendar day in one learner day", () => {
    const evening = dayKey(new Date("2026-12-10T23:30:00+03:00"), RIYADH);
    const lateNight = dayKey(new Date("2026-12-11T03:30:00+03:00"), RIYADH);
    expect(evening).toBe("2026-12-10");
    expect(lateNight).toBe("2026-12-10");
  });

  it("starts the new day at 04:00, not at 03:59", () => {
    expect(dayKey(new Date("2026-12-11T03:59:00+03:00"), RIYADH)).toBe("2026-12-10");
    expect(dayKey(new Date("2026-12-11T04:00:00+03:00"), RIYADH)).toBe("2026-12-11");
  });

  it("does not use the UTC midnight (03:00 in Riyadh) as the boundary", () => {
    // The FSRS library counts days at 00:00 UTC; the learner's day must not.
    expect(dayKey(new Date("2026-12-11T00:00:00Z"), RIYADH)).toBe("2026-12-10");
    expect(dayKey(new Date("2026-12-11T01:00:00Z"), RIYADH)).toBe("2026-12-11");
  });

  it("follows the learner's own time zone", () => {
    const at = new Date("2026-12-11T02:00:00Z");
    expect(dayKey(at, "Asia/Riyadh")).toBe("2026-12-11");
    expect(dayKey(at, "America/New_York")).toBe("2026-12-10");
  });

  it("keeps a daylight-saving day boundary at 04:00 local", () => {
    // New York springs forward on 2027-03-14 at 02:00; 03:59 and 04:00 local still straddle a day.
    expect(dayKey(new Date("2027-03-14T03:59:00-04:00"), "America/New_York")).toBe("2027-03-13");
    expect(dayKey(new Date("2027-03-14T04:00:00-04:00"), "America/New_York")).toBe("2027-03-14");
  });
});

describe("learner-day dates", () => {
  it("maps a key to noon UTC, so whole-day maths equals the key difference", () => {
    expect(learnerDayDate("2026-12-10").toISOString()).toBe("2026-12-10T12:00:00.000Z");
    expect(daysBetween("2026-12-10", "2026-12-13")).toBe(3);
    expect(daysBetween("2026-12-13", "2026-12-10")).toBe(-3);
    expect(daysBetween("2026-12-31", "2027-01-01")).toBe(1);
  });

  it("takes the month of a key", () => {
    expect(monthKey("2026-12-10")).toBe("2026-12");
  });
});

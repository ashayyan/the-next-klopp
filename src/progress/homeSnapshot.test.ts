// @vitest-environment node
// homeSnapshot reads the stored `lastUnit` back (CR-A01): a unit written by recordStudyUnit must come
// out of the snapshot, so the recap cue can name it.
import { describe, expect, it } from "vitest";
import { setNowForWalker } from "./clock.ts";
import { homeSnapshot, lastUnitOf } from "./homeSnapshot.ts";
import { recap } from "./recap.ts";
import { recordStudyUnit } from "./studyDays.ts";
import { testStore } from "./testing.ts";

describe("lastUnitOf", () => {
  it("reads a well-formed row and rejects a bad day", () => {
    const row = { key: "lastUnit", value: { kind: "review", day: "2026-11-29", count: 4 } };
    expect(lastUnitOf(row)).toMatchObject({ kind: "review", day: "2026-11-29", count: 4 });
    expect(
      lastUnitOf({ key: "lastUnit", value: { kind: "review", day: "dddd-dd-dd" } }),
    ).toBeNull();
    expect(lastUnitOf({ key: "lastUnit", value: { kind: "review", day: "2026-1-1" } })).toBeNull();
  });
});

describe("homeSnapshot lastUnit", () => {
  it("returns the unit recordStudyUnit wrote and feeds the recap cue", async () => {
    setNowForWalker(new Date("2026-11-29T09:00:00Z"));
    const store = await testStore();
    await store.transaction((tx) => recordStudyUnit("review", 30_000, tx, { count: 4 }));
    const snap = await homeSnapshot({ store, available: [] });
    expect(snap.lastUnit).toMatchObject({ kind: "review", day: "2026-11-29", count: 4 });
    expect(snap.lastStudyDay).toBe("2026-11-29");
    setNowForWalker(new Date("2026-11-30T09:00:00Z"));
    const next = await homeSnapshot({ store, available: [] });
    const out = recap({
      today: next.today,
      lastStudyDay: next.lastStudyDay,
      lastUnit: next.lastUnit,
      lessons: [],
      order: [],
      progress: next.progress,
      due: 0,
      headingOf: () => undefined,
    });
    expect(out?.cue ?? "").toContain("4");
  });
});

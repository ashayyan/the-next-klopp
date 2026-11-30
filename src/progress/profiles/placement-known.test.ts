// @vitest-environment node
// The walker profile `placement-known` (07-18, D-07, D-22): the Start here part "The game" finished
// with both pitch-dimensions items answered Sure and right (the concept is Known), offside-position
// mixed and formation-notation new, and no lesson progress, so /learn/pitch-dimensions offers
// "Skip to the quick check". Built from the same functions the app uses, written through the real
// export, with synthetic fixed dates. `UPDATE_PROFILES=1 npx vitest run
// src/progress/profiles/placement-known.test.ts` writes the file.
import "../filereader-shim.ts";
import { describe, expect, it } from "vitest";
import { quickCheckOffer } from "../../placement/quickCheck.ts";
import {
  applyAnswer,
  conceptStates,
  emptyPlacement,
  finishedValue,
} from "../../placement/state.ts";
import { attemptOf, cellOfAnswer, type PlacementAnswer } from "../../placement/store.ts";
import { applyImport, parseImport } from "../export.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const AT = "2026-11-28T09:00:00.000Z";
const DONE = "2026-11-28T09:04:00.000Z";

function a(
  itemId: string,
  concept: string,
  extra: Partial<PlacementAnswer> & Pick<PlacementAnswer, "correct" | "confidence">,
): PlacementAnswer {
  return { partId: "the-game", itemId, concept, notSureYet: false, ms: 4000, ...extra };
}

const ANSWERS: PlacementAnswer[] = [
  a("pl-standard-pitch-size", "pitch-dimensions", {
    choiceId: "b",
    correct: true,
    confidence: "sure",
  }),
  a("law1-touchline-range", "pitch-dimensions", {
    choiceId: "a",
    correct: true,
    confidence: "sure",
  }),
  a("offside-zone-tap", "offside-position", { correct: true, confidence: "guess" }),
  a("offside-level-onside", "offside-position", {
    choiceId: "a",
    correct: false,
    confidence: "sure",
  }),
  a("formation-first-number", "formation-notation", {
    choiceId: "a",
    correct: false,
    confidence: "guess",
  }),
  a("formation-adds-to-ten", "formation-notation", {
    correct: false,
    confidence: null,
    notSureYet: true,
  }),
];

async function placementKnown() {
  let value = emptyPlacement();
  for (const answer of ANSWERS) {
    value = applyAnswer(
      value,
      {
        partId: answer.partId,
        itemId: answer.itemId,
        cell: cellOfAnswer(answer),
        ...(answer.choiceId === undefined || answer.notSureYet
          ? {}
          : { choiceId: answer.choiceId }),
      },
      AT,
    );
  }
  value = finishedValue(value, "the-game", DONE);
  return {
    value,
    profile: await buildProfile({
      settings: [{ key: "placement", value }],
      attempts: ANSWERS.map((answer) => attemptOf(answer, AT)),
      studyDays: [{ day: "2026-11-28", units: 6, minutes: 5, lowEnergy: false }],
    }),
  };
}

describe("placement-known profile", () => {
  it("holds a finished the-game where pitch-dimensions is Known, and no lesson progress", async () => {
    const { value, profile } = await placementKnown();
    writeOrCheckProfile("placement-known", profile);
    const views = conceptStates(
      value,
      ANSWERS.map((x) => ({ id: x.itemId, concept: x.concept })),
    );
    expect(views["pitch-dimensions"]?.state).toBe("known");
    expect(views["offside-position"]?.state).not.toBe("known");
    expect(views["formation-notation"]?.state).not.toBe("known");
    const table = (name: string) => profile.data.data.find((entry) => entry.tableName === name);
    expect(table("lessonProgress")?.rows).toHaveLength(0);
    expect(table("cards")?.rows).toHaveLength(0);
    const lesson = { concepts: ["pitch-dimensions"], steps: [{ id: "q", stage: "lock-in" }] };
    expect(quickCheckOffer(lesson, (c) => views[c]?.state ?? "new", false)).toBe("q");
  });

  it("imports through the real import path", async () => {
    const { readFileSync } = await import("node:fs");
    const text = readFileSync("tests/walker/profiles/placement-known.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    expect(await store.attempts.count()).toBe(6);
    expect(await store.lessonProgress.count()).toBe(0);
  });
});

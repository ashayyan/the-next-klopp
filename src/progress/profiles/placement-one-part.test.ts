// @vitest-environment node
// The walker profile `placement-one-part` (07-08, D-07): the Start here part "The game" finished with
// a mix of cells (S, G, M, W and N) across its three concepts, the other three parts not started, and
// no PFSA answer, so the map shows the once-only PFSA card. Built from the same functions the app
// uses (`attemptOf`, `applyAnswer`, `finishedValue`), written through the real export, with synthetic
// fixed dates. `UPDATE_PROFILES=1 npx vitest run src/progress/profiles/placement-one-part.test.ts`
// writes the file.
import "../filereader-shim.ts";
import { describe, expect, it } from "vitest";
import { classifyConcept } from "../../placement/classify.ts";
import { applyAnswer, emptyPlacement, finishedValue, latestCells } from "../../placement/state.ts";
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

/** pitch-dimensions S S (known); offside-position G M (shaky, one sure mistake); formation-notation W N (new). */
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

async function placementOnePart() {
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

describe("placement-one-part profile", () => {
  it("holds a finished the-game with six answers, three concept states and no PFSA answer", async () => {
    const { value, profile } = await placementOnePart();
    writeOrCheckProfile("placement-one-part", profile);
    expect(value.parts["the-game"]).toMatchObject({ status: "finished", attemptNo: 1 });
    expect(value.pfsa).toBeUndefined();
    expect(Object.keys(value.parts)).toEqual(["the-game"]);
    const cells = latestCells(
      value,
      ANSWERS.map((x) => ({ id: x.itemId, concept: x.concept })),
    );
    expect(classifyConcept(cells["pitch-dimensions"] ?? [])).toBe("known");
    expect(classifyConcept(cells["offside-position"] ?? [])).toBe("shaky");
    expect(classifyConcept(cells["formation-notation"] ?? [])).toBe("new");
    const table = (name: string) => profile.data.data.find((entry) => entry.tableName === name);
    expect(table("attempts")?.rows).toHaveLength(6);
    expect(table("cards")?.rows).toHaveLength(0);
  });

  it("imports through the real import path", async () => {
    const { readFileSync } = await import("node:fs");
    const text = readFileSync("tests/walker/profiles/placement-one-part.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    expect(await store.attempts.count()).toBe(6);
    expect(await store.cards.count()).toBe(0);
  });
});

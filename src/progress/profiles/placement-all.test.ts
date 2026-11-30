// @vitest-environment node
// The walker profile `placement-all` (07-08, D-07): all four Start here parts finished (every concept
// has a state), the PFSA question answered with two courses, and two concepts set by the learner. The
// map then shows "Back to home" as its only primary, the PFSA lines and "(you set this)" twice.
// Answers are made from content/placement/placement.json with a fixed pattern per concept pair, so
// the profile follows the questions without anyone writing an answer by hand. Built with the same
// functions the app uses, written through the real export, with synthetic fixed dates.
// `UPDATE_PROFILES=1 npx vitest run src/progress/profiles/placement-all.test.ts` writes the file.
import "../filereader-shim.ts";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { classifyConcept } from "../../placement/classify.ts";
import {
  applyAnswer,
  emptyPlacement,
  finishedValue,
  latestCells,
  type PartId,
  withOverride,
} from "../../placement/state.ts";
import { attemptOf, cellOfAnswer, type PlacementAnswer } from "../../placement/store.ts";
import { type Placement, placementSchema } from "../../schemas/placement.ts";
import { applyImport, parseImport } from "../export.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const PLACEMENT: Placement = placementSchema.parse(
  JSON.parse(readFileSync("content/placement/placement.json", "utf8")),
);

/** Concept pair 0 is sure and right (known), pair 1 a guess and a sure mistake (shaky), pair 2 wrong and not sure (new). */
function answerFor(
  partId: PartId,
  item: Placement["parts"][number]["items"][number],
  position: number,
): PlacementAnswer {
  const pair = Math.floor(position / 2) % 3;
  const second = position % 2 === 1;
  const base = { partId, itemId: item.id, concept: item.concept, ms: 4000 + position * 100 };
  const choice = (correct: boolean) =>
    item.type === "choice"
      ? {
          choiceId: correct
            ? item.answer
            : (item.options.find((option) => option.id !== item.answer)?.id ?? item.answer),
        }
      : {};
  if (pair === 0) {
    return { ...base, ...choice(true), correct: true, confidence: "sure", notSureYet: false };
  }
  if (pair === 1) {
    return second
      ? { ...base, ...choice(false), correct: false, confidence: "sure", notSureYet: false }
      : { ...base, ...choice(true), correct: true, confidence: "guess", notSureYet: false };
  }
  return second
    ? { ...base, correct: false, confidence: null, notSureYet: true }
    : { ...base, ...choice(false), correct: false, confidence: "guess", notSureYet: false };
}

async function placementAll() {
  let value = emptyPlacement();
  const answers: { answer: PlacementAnswer; at: string }[] = [];
  PLACEMENT.parts.forEach((part, partIndex) => {
    const partId = part.id as PartId;
    part.items.forEach((item, position) => {
      const at = new Date(Date.UTC(2026, 10, 28 + partIndex, 9, position)).toISOString();
      const answer = answerFor(partId, item, position);
      answers.push({ answer, at });
      value = applyAnswer(
        value,
        {
          partId,
          itemId: item.id,
          cell: cellOfAnswer(answer),
          ...(answer.choiceId === undefined || answer.notSureYet
            ? {}
            : { choiceId: answer.choiceId }),
        },
        at,
      );
    });
    value = finishedValue(
      value,
      partId,
      new Date(Date.UTC(2026, 10, 28 + partIndex, 9, 10)).toISOString(),
    );
  });
  value = withOverride(value, "pitch-dimensions", "new");
  value = withOverride(value, "expected-goals", "known");
  value = {
    ...value,
    pfsa: {
      asked: true,
      courses: ["level-2-opposition-analysis", "level-2-data-analysis"],
    },
  };
  return {
    value,
    profile: await buildProfile({
      settings: [{ key: "placement", value }],
      attempts: answers.map(({ answer, at }) => attemptOf(answer, at)),
      studyDays: [
        { day: "2026-11-28", units: 6, minutes: 5, lowEnergy: false },
        { day: "2026-11-29", units: 6, minutes: 5, lowEnergy: false },
        { day: "2026-11-30", units: 6, minutes: 5, lowEnergy: false },
        { day: "2026-12-01", units: 6, minutes: 5, lowEnergy: false },
      ],
    }),
  };
}

describe("placement-all profile", () => {
  it("holds four finished parts, the PFSA answer and two overrides", async () => {
    const { value, profile } = await placementAll();
    writeOrCheckProfile("placement-all", profile);
    expect(Object.keys(value.parts)).toHaveLength(4);
    for (const entry of Object.values(value.parts)) expect(entry?.status).toBe("finished");
    expect(Object.keys(value.latest)).toHaveLength(24);
    expect(value.overrides).toEqual({ "pitch-dimensions": "new", "expected-goals": "known" });
    expect(value.pfsa?.courses).toEqual(["level-2-opposition-analysis", "level-2-data-analysis"]);
    const items = PLACEMENT.parts.flatMap((part) =>
      part.items.map((item) => ({ id: item.id, concept: item.concept })),
    );
    const states = new Set(
      Object.values(latestCells(value, items)).map((cells) => classifyConcept(cells)),
    );
    expect([...states].sort()).toEqual(["known", "new", "shaky"]);
    const table = (name: string) => profile.data.data.find((entry) => entry.tableName === name);
    expect(table("attempts")?.rows).toHaveLength(24);
    expect(table("cards")?.rows).toHaveLength(0);
  });

  it("imports through the real import path", async () => {
    const text = readFileSync("tests/walker/profiles/placement-all.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    expect(await store.attempts.count()).toBe(24);
    expect(await store.cards.count()).toBe(0);
  });
});

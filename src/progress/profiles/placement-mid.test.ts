// @vitest-environment node
// The walker profile `placement-mid` (07-05, D-07): the Start here part "The game" with three
// answers stored, so a walker test opens it at question 4. Built from the same functions the app uses
// (`attemptOf`, `applyAnswer`), written through the real export, with synthetic fixed dates.
// `UPDATE_PROFILES=1 npx vitest run src/progress/profiles/placement-mid.test.ts` writes the file.
import "../filereader-shim.ts";
import { describe, expect, it } from "vitest";
import { cellOf } from "../../placement/classify.ts";
import { applyAnswer, emptyPlacement } from "../../placement/state.ts";
import { attemptOf, type PlacementAnswer } from "../../placement/store.ts";
import { applyImport, parseImport } from "../export.ts";
import { testStore } from "../testing.ts";
import { buildProfile, writeOrCheckProfile } from "./build.ts";

const AT = "2026-11-28T09:00:00.000Z";

const ANSWERS: PlacementAnswer[] = [
  {
    partId: "the-game",
    itemId: "pl-standard-pitch-size",
    concept: "pitch-dimensions",
    choiceId: "b",
    correct: true,
    confidence: "sure",
    notSureYet: false,
    ms: 4200,
  },
  {
    partId: "the-game",
    itemId: "law1-touchline-range",
    concept: "pitch-dimensions",
    choiceId: "a",
    correct: false,
    confidence: "guess",
    notSureYet: false,
    ms: 5100,
  },
  {
    partId: "the-game",
    itemId: "offside-zone-tap",
    concept: "offside-position",
    correct: false,
    confidence: null,
    notSureYet: true,
    ms: 3000,
  },
];

async function placementMid() {
  let value = emptyPlacement();
  for (const answer of ANSWERS) {
    const cell = cellOf({
      notSureYet: answer.notSureYet,
      correct: answer.correct,
      confidence: answer.confidence,
    });
    value = applyAnswer(
      value,
      {
        partId: answer.partId,
        itemId: answer.itemId,
        cell,
        ...(answer.choiceId === undefined || answer.notSureYet
          ? {}
          : { choiceId: answer.choiceId }),
      },
      AT,
    );
  }
  return buildProfile({
    settings: [{ key: "placement", value }],
    attempts: ANSWERS.map((answer) => attemptOf(answer, AT)),
    studyDays: [{ day: "2026-11-28", units: 3, minutes: 4, lowEnergy: false }],
  });
}

describe("placement-mid profile", () => {
  it("holds the-game with three answers, as attempts and as the placement row", async () => {
    const profile = await placementMid();
    writeOrCheckProfile("placement-mid", profile);
    const table = (name: string) => profile.data.data.find((entry) => entry.tableName === name);
    expect(table("attempts")?.rows).toHaveLength(3);
    expect(table("cards")?.rows).toHaveLength(0);
    const row = table("settings")?.rows.find((r) => (r as { key: string }).key === "placement") as
      | { value: { parts: Record<string, { status: string }>; latest: Record<string, unknown> } }
      | undefined;
    expect(row?.value.parts["the-game"]?.status).toBe("in-progress");
    expect(Object.keys(row?.value.latest ?? {})).toHaveLength(3);
  });

  it("imports through the real import path", async () => {
    const { readFileSync } = await import("node:fs");
    const text = readFileSync("tests/walker/profiles/placement-mid.json", "utf8");
    const parsed = await parseImport({ size: text.length, text: async () => text });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const store = await testStore();
    await applyImport(parsed.data, store);
    expect(await store.attempts.count()).toBe(3);
    expect(await store.cards.count()).toBe(0);
  });
});

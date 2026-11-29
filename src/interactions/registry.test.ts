// @vitest-environment node
// The registry contract (CONT-03, 05-UI-SPEC "Registry gaps"): every entry has a props schema, a
// fallback (a component or "same") and an oracle file `tests/oracles/<id>.ts` exporting `complete`
// and `assertDone`, registered in tests/oracles/index.ts. The registry and INTERACTION_PROPS name
// the same ids, so the validator and the app check the same settings.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findInteraction, INTERACTIONS, type InteractionEntry } from "./registry.ts";
import { INTERACTION_PROPS } from "./schemas.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const oracleIndex = readFileSync(join(ROOT, "tests", "oracles", "index.ts"), "utf8");

/** Every gap of one entry, as readable lines; empty when the entry is complete. */
function registryGaps(entry: InteractionEntry, index: string): string[] {
  const gaps: string[] = [];
  if (!entry.props || typeof entry.props.safeParse !== "function") gaps.push("no props schema");
  if (entry.fallback !== "same" && typeof entry.fallback !== "object") gaps.push("no fallback");
  if (typeof entry.component !== "object") gaps.push("no component");
  if (entry.oracle !== `tests/oracles/${entry.id}.ts`) {
    gaps.push(`oracle path is ${entry.oracle}, not tests/oracles/${entry.id}.ts`);
  }
  const file = join(ROOT, ...`tests/oracles/${entry.id}.ts`.split("/"));
  if (!existsSync(file)) {
    gaps.push(`no oracle file tests/oracles/${entry.id}.ts`);
  } else {
    const text = readFileSync(file, "utf8");
    if (!text.includes("export async function complete(")) gaps.push("oracle has no complete()");
    if (!text.includes("export async function assertDone(")) {
      gaps.push("oracle has no assertDone()");
    }
  }
  if (!index.includes(`"${entry.id}"`)) gaps.push(`no ORACLES entry "${entry.id}"`);
  return gaps;
}

describe("interaction registry", () => {
  it("holds unique kebab-case ids", () => {
    const ids = INTERACTIONS.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(KEBAB);
  });

  for (const entry of INTERACTIONS) {
    it(`${entry.id} has a props schema, a fallback and an oracle`, () => {
      expect(registryGaps(entry, oracleIndex)).toEqual([]);
    });
  }

  it("names the same ids as INTERACTION_PROPS, with the same schema", () => {
    expect(INTERACTIONS.map((e) => e.id).sort()).toEqual(Object.keys(INTERACTION_PROPS).sort());
    for (const entry of INTERACTIONS) expect(entry.props).toBe(INTERACTION_PROPS[entry.id]);
  });

  it("finds an entry by id and nothing for an unknown id", () => {
    expect(findInteraction("quiz-choice")?.id).toBe("quiz-choice");
    expect(findInteraction("no-such-interaction")).toBeUndefined();
  });

  it("registers quiz-choice as its own text version", () => {
    expect(findInteraction("quiz-choice")?.fallback).toBe("same");
  });
});

describe("registry gaps fail the test", () => {
  const base = INTERACTIONS[0] as InteractionEntry;

  it("reports an entry without a props schema", () => {
    const broken = { ...base, props: undefined } as unknown as InteractionEntry;
    expect(registryGaps(broken, oracleIndex)).toContain("no props schema");
  });

  it("reports an entry without a fallback", () => {
    const broken = { ...base, fallback: undefined } as unknown as InteractionEntry;
    expect(registryGaps(broken, oracleIndex)).toContain("no fallback");
  });

  it("reports an entry without an oracle file or ORACLES entry", () => {
    const broken = { ...base, id: "no-oracle-here", oracle: "tests/oracles/no-oracle-here.ts" };
    expect(registryGaps(broken, oracleIndex)).toEqual([
      "no oracle file tests/oracles/no-oracle-here.ts",
      'no ORACLES entry "no-oracle-here"',
    ]);
  });
});

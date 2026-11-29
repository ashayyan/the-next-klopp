// @vitest-environment node
// The data behind virtual:tnk-start: the real placement file against the real concept map and
// registry. A draft file that is not selected leaves the module empty.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { placementSchema } from "../../../src/schemas/placement.ts";
import type { AliasesLike, RegistryEntryLike } from "./curriculum.ts";
import {
  buildStartData,
  renderStartModule,
  type StartLesson,
  type TitledConcept,
} from "./start.ts";

const root = join(import.meta.dirname, "..", "..", "..");
const json = (path: string): unknown => JSON.parse(readFileSync(join(root, path), "utf8"));

const placement = placementSchema.parse(json("content/placement/placement.json"));
const conceptMap = json("research/concept-map.json") as { concepts: readonly TitledConcept[] };
const registry = json("research/SOURCE_REGISTRY.json") as RegistryEntryLike[];
const aliases = json("research/SOURCE_ALIASES.json") as AliasesLike;

const conceptIds = [
  ...new Set(placement.parts.flatMap((part) => part.items.map((item) => item.concept))),
];

const input = (lessons: readonly StartLesson[] = [], selected = true) => ({
  placement,
  selected,
  conceptMap,
  registry,
  aliases,
  lessons,
});

describe("buildStartData", () => {
  it("is empty when placement is missing or not selected into this build", () => {
    const empty = { placement: null, pfsa: null, concepts: {}, meetIn: {}, sources: {} };
    expect(buildStartData({ ...input(), placement: null })).toEqual(empty);
    expect(buildStartData(input([], false))).toEqual(empty);
  });

  it("carries every part and one entry per placement concept, each with a track title", () => {
    const data = buildStartData(input());
    expect(data.placement?.parts).toHaveLength(4);
    expect(Object.keys(data.concepts).sort()).toEqual([...conceptIds].sort());
    for (const concept of Object.values(data.concepts)) {
      expect(concept.title.length).toBeGreaterThan(0);
      expect(concept.trackTitle.length).toBeGreaterThan(0);
    }
  });

  it("points a concept at the lesson that teaches it, else at its track", () => {
    const concept = conceptIds[0] as string;
    const track = (conceptMap.concepts.find((c) => c.id === concept) as TitledConcept).track;
    const lesson: StartLesson = {
      id: "teacher",
      title: "A teaching lesson",
      track,
      chapter: "part-a",
      concepts: [concept],
      status: "shipped",
      fixture: false,
    };
    expect(buildStartData(input([lesson])).meetIn[concept]).toBe("A teaching lesson");
    expect(buildStartData(input([{ ...lesson, fixture: true }])).meetIn[concept]).toBe(
      buildStartData(input()).concepts[concept]?.trackTitle,
    );
    expect(buildStartData(input([{ ...lesson, status: "draft" }])).meetIn[concept]).toBe(
      buildStartData(input()).concepts[concept]?.trackTitle,
    );
  });

  it("carries the registry entry of the guess line and of every item source", () => {
    const { sources } = buildStartData(input());
    expect(sources["src-richland-pretesting-2009"]).toBeDefined();
    for (const part of placement.parts) {
      for (const item of part.items)
        for (const id of item.sources) expect(sources[id]).toBeDefined();
    }
  });
});

describe("renderStartModule", () => {
  it("writes five named exports that parse back to the data", () => {
    const data = buildStartData(input());
    const text = renderStartModule(data);
    const names = [...text.matchAll(/^export const (\w+) = /gm)].map((m) => m[1]);
    expect(names).toEqual(["placement", "pfsa", "concepts", "meetIn", "sources"]);
    const line = text.split("\n").find((l) => l.startsWith("export const meetIn")) ?? "";
    expect(JSON.parse(line.slice("export const meetIn = ".length, -1))).toEqual(data.meetIn);
  });
});

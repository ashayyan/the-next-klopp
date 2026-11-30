// @vitest-environment node
// The data behind virtual:tnk-start: the real placement file against the real concept map and
// registry. A draft file that is not selected leaves the module empty. The PFSA course list is its
// own file with its own status (ADR 0020): it is in the module only when it is selected itself.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GOALS_SOURCE_IDS } from "../../../src/placement/sourceIds.ts";
import { pfsaSchema } from "../../../src/schemas/pfsa.ts";
import { placementSchema } from "../../../src/schemas/placement.ts";
import { roleCardsSchema } from "../../../src/schemas/roleCards.ts";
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
const pfsa = pfsaSchema.parse(json("content/pfsa/pfsa.json"));
const conceptMap = json("research/concept-map.json") as { concepts: readonly TitledConcept[] };
const registry = json("research/SOURCE_REGISTRY.json") as RegistryEntryLike[];
const aliases = json("research/SOURCE_ALIASES.json") as AliasesLike;

const roleCards = roleCardsSchema.parse(json("content/roles/role-cards.json"));
const roleTitles = json("research/roles.json") as { id: string; title: string }[];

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
    // The goals page (07-14) cites two sources whether or not placement is in the build, so only they remain.
    const empty = {
      placement: null,
      pfsa: null,
      concepts: {},
      meetIn: {},
      roleCards: null,
      roles: [],
      roleLessons: {},
    };
    for (const data of [
      buildStartData({ ...input(), placement: null }),
      buildStartData(input([], false)),
    ]) {
      const { sources, ...rest } = data;
      expect(rest).toEqual(empty);
      expect(Object.keys(sources).sort()).toEqual([...GOALS_SOURCE_IDS].sort());
    }
  });

  it("puts the two study-plan sources of the goals page in the slice (07-14)", () => {
    const { sources } = buildStartData(input());
    for (const id of GOALS_SOURCE_IDS) expect(Object.keys(sources)).toContain(id);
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

describe("buildStartData PFSA list (ADR 0020)", () => {
  const withPfsa = (selected: boolean, pfsaSelected: boolean) => ({
    ...input([], selected),
    pfsa,
    pfsaSelected,
  });

  it("carries the list only when its own file is selected, whatever placement does", () => {
    const shown = { source: pfsa.source, courses: pfsa.courses };
    expect(buildStartData(withPfsa(true, true)).pfsa).toEqual(shown);
    expect(buildStartData(withPfsa(false, true)).pfsa).toEqual(shown);
    // Placement shipped, the PFSA list a draft: the question is hidden, the items still ship.
    const hidden = buildStartData(withPfsa(true, false));
    expect(hidden.pfsa).toBeNull();
    expect(hidden.placement?.parts).toHaveLength(4);
    expect(buildStartData(withPfsa(false, false)).pfsa).toBeNull();
    expect(buildStartData(input()).pfsa).toBeNull();
  });

  it("never carries the status or the author of the list", () => {
    expect(Object.keys(buildStartData(withPfsa(true, true)).pfsa ?? {}).sort()).toEqual([
      "courses",
      "source",
    ]);
  });

  it("puts the PFSA source in the slice only with the list", () => {
    for (const selected of [true, false]) {
      expect(buildStartData(withPfsa(selected, true)).sources[pfsa.source]).toBeDefined();
      expect(buildStartData(withPfsa(selected, false)).sources[pfsa.source]).toBeUndefined();
    }
  });

  it("writes no course name into the module while the list is left out", () => {
    const text = renderStartModule(buildStartData(withPfsa(true, false)));
    for (const course of pfsa.courses) expect(text).not.toContain(course.name);
    const shown = renderStartModule(buildStartData(withPfsa(true, true)));
    for (const course of pfsa.courses) expect(shown).toContain(course.name);
  });
});

describe("renderStartModule", () => {
  it("writes eight named exports that parse back to the data", () => {
    const data = buildStartData(input());
    const text = renderStartModule(data);
    const names = [...text.matchAll(/^export const (\w+) = /gm)].map((m) => m[1]);
    expect(names).toEqual([
      "placement",
      "pfsa",
      "concepts",
      "meetIn",
      "sources",
      "roleCards",
      "roles",
      "roleLessons",
    ]);
    const line = text.split("\n").find((l) => l.startsWith("export const meetIn")) ?? "";
    expect(JSON.parse(line.slice("export const meetIn = ".length, -1))).toEqual(data.meetIn);
  });
});

describe("buildStartData role slices (07-12)", () => {
  const withRoles = (lessons: readonly StartLesson[] = [], selected = true) => ({
    ...input(lessons),
    roleCards,
    roleCardsSelected: selected,
    roleTitles,
  });
  const lesson = (over: Partial<StartLesson>): StartLesson => ({
    id: "teacher",
    title: "A teaching lesson",
    track: "t01-the-game",
    chapter: "part-a",
    concepts: [conceptIds[0] as string],
    status: "shipped",
    fixture: false,
    roles: ["head-coach"],
    ...over,
  });

  it("leaves the cards out when the build does not select them, even with placement", () => {
    const data = buildStartData(withRoles([], false));
    expect(data.roleCards).toBeNull();
    expect(data.roles).toEqual([]);
    expect(data.roleLessons).toEqual({});
    expect(data.placement?.parts).toHaveLength(4);
  });

  it("carries the cards without placement, the 15 roles in roles.json order and every cited source", () => {
    const data = buildStartData({ ...withRoles(), placement: null });
    expect(data.placement).toBeNull();
    expect(data.roles.map((r) => r.id)).toEqual(roleTitles.map((r) => r.id));
    expect(data.roles).toHaveLength(15);
    expect(data.roles.filter((r) => r.tier === "senior")).toHaveLength(8);
    const cited = roleCards.roles.flatMap((card) =>
      [
        card.purpose,
        card.reportsTo,
        ...(card.responsibilities ?? []),
        ...(card.decisions ?? []),
      ].flatMap((line) => ("notStated" in line ? [] : line.sources)),
    );
    expect(cited.length).toBeGreaterThan(0);
    for (const id of cited) expect(data.sources[id], id).toBeDefined();
  });

  it("lists only shipped, non-fixture lessons per role, in study order", () => {
    const data = buildStartData(
      withRoles([
        lesson({ id: "b-lesson", title: "B", concepts: [conceptIds[1] as string] }),
        lesson({ id: "a-lesson", title: "A" }),
        lesson({ id: "draft-lesson", status: "draft" }),
        lesson({ id: "shippable-lesson", status: "shippable" }),
        lesson({ id: "fixture-lesson", fixture: true }),
        lesson({ id: "other-role", roles: ["club-ceo"] }),
      ]),
    );
    const ids = (data.roleLessons["head-coach"] ?? []).map((l) => l.id);
    expect(ids).toEqual(expect.arrayContaining(["a-lesson", "b-lesson"]));
    expect(ids).toHaveLength(2);
    expect(data.roleLessons["head-coach"]?.[0]?.route).toBe(`/learn/${ids[0]}`);
    expect(data.roleLessons["club-ceo"]?.map((l) => l.id)).toEqual(["other-role"]);
    expect(data.roleLessons["loan-manager"]).toEqual([]);
  });
});

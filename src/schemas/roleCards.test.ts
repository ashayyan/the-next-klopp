// The two constants of the role-cards contract (T0-04): the senior roles of brief section 7.1 (the
// brief is git-ignored, so the list is pinned here) and the 7 role-group concepts in column order.
// The concept-map and roles.json agreement is checked against the real research files.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ROLE_GROUP_IDS, roleCardsSchema, SENIOR_ROLE_IDS } from "./roleCards.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const readJson = (rel: string) => JSON.parse(readFileSync(join(ROOT, ...rel.split("/")), "utf8"));

describe("SENIOR_ROLE_IDS", () => {
  it("is the 8 senior roles of brief section 7.1, in brief order", () => {
    expect([...SENIOR_ROLE_IDS]).toEqual([
      "sporting-director",
      "head-coach",
      "head-of-performance-analysis",
      "head-of-data-science",
      "head-of-recruitment",
      "academy-director",
      "club-ceo",
      "head-of-performance",
    ]);
  });

  it("names only roles that research/roles.json holds", () => {
    const ids = new Set((readJson("research/roles.json") as { id: string }[]).map((r) => r.id));
    expect(ids.size).toBe(15);
    expect(SENIOR_ROLE_IDS.filter((id) => !ids.has(id))).toEqual([]);
  });
});

describe("ROLE_GROUP_IDS", () => {
  it("is the 7 role-group concepts in column order", () => {
    expect([...ROLE_GROUP_IDS]).toEqual([
      "club-leadership-roles",
      "coaching-roles",
      "analysis-roles",
      "data-roles",
      "recruitment-roles",
      "academy-roles",
      "performance-roles",
    ]);
  });

  it("names only concepts that research/concept-map.json holds", () => {
    const ids = new Set(
      (readJson("research/concept-map.json") as { concepts: { id: string }[] }).concepts.map(
        (c) => c.id,
      ),
    );
    expect(ROLE_GROUP_IDS.filter((id) => !ids.has(id))).toEqual([]);
  });
});

describe("roleCardsSchema", () => {
  it("accepts a file with no cards", () => {
    expect(
      roleCardsSchema.safeParse({ schemaVersion: 1, status: "draft", author: "a", roles: [] })
        .success,
    ).toBe(true);
  });
});

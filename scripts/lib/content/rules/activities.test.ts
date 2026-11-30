// The activities rule beyond the one-line fixture (07-16 Task 1), on the pattern of
// shippable.test.ts: each row breaks a valid activities file in one way, serialises it with
// JSON.stringify(value, null, 2), runs only the `activities` rule and asserts the printed lines in
// the 07-UI-SPEC terminal wording. The route case itself is the folder content/_fixtures/invalid/
// activities--route (the generic fixture test).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ACTIVITIES_PATH, loadSharedInputs, parseActivities } from "../context.ts";
import { formatIssue, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const base = JSON.parse(readFileSync(join(ROOT, ...ACTIVITIES_PATH.split("/")), "utf8"));
const RULE = RULES.filter((r) => r.id === "activities");

// biome-ignore lint/suspicious/noExplicitAny: rows edit untyped JSON copies of the file
type Doc = Record<string, any>;

function lines(doc: unknown): string[] {
  const text = typeof doc === "string" ? doc : JSON.stringify(doc, null, 2);
  const activities = parseActivities(ACTIVITIES_PATH, text);
  return runRules({ ...shared, lessons: [], activities: [activities] }, RULE).map(formatIssue);
}

/** The base file with its first activity changed. */
function withFirst(change: Doc): Doc {
  const doc = structuredClone(base) as Doc;
  doc.activities[0] = { ...doc.activities[0], ...change };
  return doc;
}

describe("activities rule", () => {
  it("prints nothing for the real file", () => {
    expect(lines(base)).toEqual([]);
  });

  it("prints nothing when the build has no activities file", () => {
    expect(runRules({ ...shared, lessons: [], activities: [] }, RULE)).toEqual([]);
  });

  it("names a concept that is not in the concept map", () => {
    const text = JSON.stringify(withFirst({ concept: "no-such-concept" }), null, 2);
    const at = text.split("\n").findIndex((l) => l.includes('"id": "placement"')) + 1;
    expect(lines(text)).toEqual([
      `${ACTIVITIES_PATH}:${at} activities: Track 0 activity “placement” tags “no-such-concept”, which is not in research/concept-map.json. Fix the id.`,
    ]);
  });

  it("names a route outside the closed list", () => {
    const text = JSON.stringify(withFirst({ route: "/tracks" }), null, 2);
    const at = text.split("\n").findIndex((l) => l.includes('"id": "placement"')) + 1;
    expect(lines(text)).toEqual([
      `${ACTIVITIES_PATH}:${at} activities: Track 0 activity “placement” points at /tracks, which is not a route. Fix the route in activities.json.`,
    ]);
  });

  it("prints both lines when an activity has a bad route and a bad concept", () => {
    const out = lines(withFirst({ route: "/x", concept: "nope" }));
    expect(out).toHaveLength(2);
    expect(out[0]).toContain("points at /x");
    expect(out[1]).toContain("tags “nope”");
  });

  it("reports a file that breaks the schema once, in plain words", () => {
    const doc = structuredClone(base) as Doc;
    doc.activities[0].durationMin = 0;
    const out = lines(doc);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain(`${ACTIVITIES_PATH}:1 activities: ${ACTIVITIES_PATH} does not match`);
    expect(out[0]).toContain("activities.0.durationMin");
  });

  it("reports repeated ids as a schema problem", () => {
    const doc = structuredClone(base) as Doc;
    doc.activities.push({ ...doc.activities[0] });
    const out = lines(doc);
    expect(out).toHaveLength(1);
    expect(out[0]).toContain("activity ids must be unique");
  });

  it("checks the Track 4 file too, and calls it Track 4", () => {
    const path = "content/tracks/t04-watch-gym/activities.json";
    const text = readFileSync(join(ROOT, ...path.split("/")), "utf8");
    const real = parseActivities(path, text);
    expect(runRules({ ...shared, lessons: [], activities: [real] }, RULE)).toEqual([]);
    const bad = JSON.parse(text);
    bad.activities[0].route = "/watch-gym/own-clip";
    const out = runRules(
      { ...shared, lessons: [], activities: [parseActivities(path, JSON.stringify(bad, null, 2))] },
      RULE,
    ).map(formatIssue);
    expect(out).toEqual([
      `${path}:5 activities: Track 4 activity “watch-gym” points at /watch-gym/own-clip, which is not a route. Fix the route in activities.json.`,
    ]);
  });

  it("finds every track's file in the tree: Track 0 and Track 4", () => {
    expect(shared.activities.map((a) => a.file)).toEqual([
      "content/tracks/t00-start-here/activities.json",
      "content/tracks/t04-watch-gym/activities.json",
    ]);
  });

  it("reports text that is not JSON", () => {
    expect(lines("{ nope")).toEqual([
      `${ACTIVITIES_PATH}:1 activities: ${ACTIVITIES_PATH} does not match schemas/activities.schema.json: it is not valid JSON. Fix the file, then validate again.`,
    ]);
  });
});

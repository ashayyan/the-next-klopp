// Edge cases of the id and duration rules that the one-line fixtures do not cover.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadLesson, loadSharedInputs } from "../context.ts";
import { formatIssue, type LessonInput, RULES, runRules } from "./index.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const shared = loadSharedInputs(ROOT);
const fx = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
const only = new Set(["unknown-ids", "duration"]);

/** The fixture lesson with some spec fields changed, run through the id and duration rules. */
function run(changes: Record<string, unknown>): string[] {
  if (!fx.spec) throw new Error("fixture lesson has no spec");
  const spec = { ...fx.spec, ...changes } as LessonInput["spec"];
  const lesson = { ...fx, spec, specText: JSON.stringify(spec, null, 2) };
  return runRules(
    { ...shared, lessons: [lesson] },
    RULES.filter((r) => only.has(r.id)),
  ).map(formatIssue);
}

describe("duration", () => {
  it("fails 4 and 13, passes 5 and 12", () => {
    expect(run({ durationMin: 4 })).toHaveLength(1);
    expect(run({ durationMin: 13 })).toHaveLength(1);
    expect(run({ durationMin: 5 })).toEqual([]);
    expect(run({ durationMin: 12 })).toEqual([]);
  });
});

describe("unknown-ids", () => {
  it("passes the real fixture lesson", () => {
    expect(run({})).toEqual([]);
  });

  it("names an unknown competency, concept and track once each", () => {
    expect(run({ competencies: ["no-such-competency"] })).toEqual([
      expect.stringContaining(
        "Competency “no-such-competency” is not in research/competencies.json.",
      ),
    ]);
    expect(run({ concepts: ["no-such-concept"] })).toEqual([
      expect.stringContaining("Concept “no-such-concept” is not in research/concept-map.json."),
    ]);
    const track = run({ track: "t99-nowhere" });
    expect(track).toHaveLength(1);
    expect(track[0]).toContain("Track “t99-nowhere” is not in src/content/tracks.ts.");
  });

  it("flags a concept that belongs to another track", () => {
    const lines = run({ concepts: ["role-map"] });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("concept “role-map”, which is in t00-start-here, part A");
  });
});

describe("lesson-id", () => {
  const rule = RULES.filter((r) => r.id === "lesson-id");
  const check = (lessons: LessonInput[]) => runRules({ ...shared, lessons }, rule).map(formatIssue);

  it("passes the real fixture in its own folder", () => {
    expect(check([fx])).toEqual([]);
  });

  it("fails a fixture whose folder is not its id", () => {
    expect(check([{ ...fx, dir: "content/_fixtures/fx-renamed" }])).toEqual([
      expect.stringContaining(
        "is in content/_fixtures/fx-renamed, but its id, track and chapter put it in content/_fixtures/fx-a-goal-in-ten-actions",
      ),
    ]);
  });

  it("fails a track lesson whose folder disagrees with track, chapter or id", () => {
    if (!fx.spec) throw new Error("fixture lesson has no spec");
    const spec = fx.spec;
    const right = `content/tracks/${spec.track}/${spec.chapter}/${spec.id}`;
    expect(check([{ ...fx, fixture: false, dir: right }])).toEqual([]);
    for (const dir of [
      `content/tracks/t00-start-here/${spec.chapter}/${spec.id}`,
      `content/tracks/${spec.track}/part-g/${spec.id}`,
      `content/tracks/${spec.track}/${spec.chapter}/other-id`,
    ]) {
      expect(check([{ ...fx, fixture: false, dir }]), dir).toHaveLength(1);
    }
  });

  it("fails both lessons of a duplicated id", () => {
    const twin = { ...fx, dir: "content/_fixtures/fx-a-goal-in-ten-actions-copy" };
    const out = check([fx, twin]);
    expect(out.filter((l) => l.includes("is also used by"))).toHaveLength(2);
  });
});

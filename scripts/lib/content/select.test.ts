import { describe, expect, it } from "vitest";
import { type SelectMode, selectContent, selectLessons } from "./select.ts";

const lesson = (id: string, status: string, fixture = false, reference = false) => ({
  spec: { id, status, ...(reference ? { reference: true } : {}) },
  fixture,
});

const ALL = [
  lesson("draft", "draft"),
  lesson("review", "review"),
  lesson("shippable", "shippable"),
  lesson("shipped", "shipped"),
  lesson("fx-draft", "draft", true),
  lesson("fx-shipped", "shipped", true),
];

const ids = (mode: SelectMode) => selectLessons(ALL, mode).map((l) => l.spec.id);

describe("selectLessons", () => {
  it("returns every lesson and fixture under vitest", () => {
    expect(ids({ command: "serve", includeFixtures: false, test: true })).toEqual(
      ALL.map((l) => l.spec.id),
    );
    expect(ids({ command: "build", includeFixtures: false, test: true })).toHaveLength(ALL.length);
  });

  it("serves every status in dev and no fixture without the flag", () => {
    expect(ids({ command: "serve", includeFixtures: false, test: false })).toEqual([
      "draft",
      "review",
      "shippable",
      "shipped",
    ]);
  });

  it("adds the fixtures to dev with the flag", () => {
    expect(ids({ command: "serve", includeFixtures: true, test: false })).toEqual([
      "draft",
      "review",
      "shippable",
      "shipped",
      "fx-draft",
      "fx-shipped",
    ]);
  });

  it("builds shipped and shippable lessons plus fixtures with the flag, leaving drafts out", () => {
    expect(ids({ command: "build", includeFixtures: true, test: false })).toEqual([
      "shippable",
      "shipped",
      "fx-draft",
      "fx-shipped",
    ]);
  });

  it("builds shipped lessons only without the flag, never a fixture", () => {
    expect(ids({ command: "build", includeFixtures: false, test: false })).toEqual(["shipped"]);
  });

  describe("reference lesson (07 D-06, D-07)", () => {
    const WITH_REFERENCE = [...ALL, lesson("golden", "draft", false, true)];
    const pick = (mode: SelectMode) => selectLessons(WITH_REFERENCE, mode).map((l) => l.spec.id);

    it("keeps a reference draft in the fixtures build, next to the drafts it still drops", () => {
      const out = pick({ command: "build", includeFixtures: true, test: false });
      expect(out).toContain("golden");
      expect(out).not.toContain("draft");
      expect(out).not.toContain("review");
    });

    it("drops a reference draft from the study and Vercel build", () => {
      expect(pick({ command: "build", includeFixtures: false, test: false })).toEqual(["shipped"]);
    });

    it("keeps a shipped reference lesson in the study build like any shipped lesson", () => {
      const shipped = [lesson("golden", "shipped", false, true), lesson("other", "draft")];
      expect(
        selectLessons(shipped, { command: "build", includeFixtures: false, test: false }).map(
          (l) => l.spec.id,
        ),
      ).toEqual(["golden"]);
    });

    it("serves and tests it like every other lesson", () => {
      expect(pick({ command: "serve", includeFixtures: false, test: false })).toContain("golden");
      expect(pick({ command: "build", includeFixtures: false, test: true })).toContain("golden");
    });

    it("a lesson with reference false is not kept", () => {
      const off = [{ spec: { id: "off", status: "draft", reference: false }, fixture: false }];
      expect(selectLessons(off, { command: "build", includeFixtures: true, test: false })).toEqual(
        [],
      );
    });
  });

  it("does not mutate its input", () => {
    const copy = structuredClone(ALL);
    selectLessons(ALL, { command: "build", includeFixtures: false, test: false });
    expect(ALL).toEqual(copy);
  });
});

describe("selectContent", () => {
  const modes: Record<string, SelectMode> = {
    test: { command: "build", includeFixtures: false, test: true },
    serve: { command: "serve", includeFixtures: false, test: false },
    fixtures: { command: "build", includeFixtures: true, test: false },
    study: { command: "build", includeFixtures: false, test: false },
  };

  it("carries a draft file in tests, dev and the fixtures build", () => {
    expect(selectContent("draft", modes.test as SelectMode)).toBe(true);
    expect(selectContent("draft", modes.serve as SelectMode)).toBe(true);
    expect(selectContent("draft", modes.fixtures as SelectMode)).toBe(true);
  });

  it("keeps a draft file out of the study and Vercel builds (T-07-12)", () => {
    expect(selectContent("draft", modes.study as SelectMode)).toBe(false);
  });

  it("carries a shipped file in every build", () => {
    for (const mode of Object.values(modes)) expect(selectContent("shipped", mode)).toBe(true);
  });
});

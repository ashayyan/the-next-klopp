// The content file hash (D-25): stable across key order and whitespace, blind to `status`, and
// sensitive to any other edit, so a verifier record goes stale exactly when the content changes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { chapterSha256, contentFileSha256 } from "./contentHash.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..");
const placement = JSON.parse(readFileSync(join(ROOT, "content/placement/placement.json"), "utf8"));
const pfsa = JSON.parse(readFileSync(join(ROOT, "content/pfsa/pfsa.json"), "utf8"));
const chapters = JSON.parse(
  readFileSync(join(ROOT, "content/tracks/t01-the-game/chapters.json"), "utf8"),
);
const mission = JSON.parse(
  readFileSync(
    join(ROOT, "content/watch-gym/level-1/wg1-city-liverpool-shot-spot/mission.json"),
    "utf8",
  ),
);

describe("contentFileSha256", () => {
  it("is a 64-character hex digest", () => {
    expect(contentFileSha256("placement", placement)).toMatch(/^[a-f0-9]{64}$/);
  });

  it("is stable across key order and whitespace", () => {
    const reordered = JSON.parse(
      JSON.stringify({ parts: placement.parts, author: placement.author, ...placement }, null, 4),
    );
    const reversed = Object.fromEntries(Object.entries(placement).reverse());
    expect(contentFileSha256("placement", reordered)).toBe(
      contentFileSha256("placement", placement),
    );
    expect(contentFileSha256("placement", reversed)).toBe(
      contentFileSha256("placement", placement),
    );
  });

  it("ignores status, so shipping a verified file keeps the record valid", () => {
    const shipped = { ...placement, status: "shipped" };
    expect(contentFileSha256("placement", shipped)).toBe(contentFileSha256("placement", placement));
  });

  it("changes when one item's answer changes", () => {
    const edited = structuredClone(placement);
    const item = edited.parts[0].items[0];
    item.answer = item.options.find((o: { id: string }) => o.id !== item.answer).id;
    expect(contentFileSha256("placement", edited)).not.toBe(
      contentFileSha256("placement", placement),
    );
  });

  it("changes when the author or a source changes", () => {
    const base = contentFileSha256("placement", placement);
    for (const edit of [
      (d: typeof placement) => {
        d.author = "someone-else";
      },
      (d: typeof placement) => {
        d.parts[1].items[0].sources = ["src-ifab-offside"];
      },
    ]) {
      const d = structuredClone(placement);
      edit(d);
      expect(contentFileSha256("placement", d)).not.toBe(base);
    }
  });

  it("hashes the PFSA list on its own (ADR 0020): a course name, the source or the author moves it, status does not", () => {
    const base = contentFileSha256("pfsa", pfsa);
    expect(contentFileSha256("pfsa", { ...pfsa, status: "shipped" })).toBe(base);
    for (const edit of [
      (d: typeof pfsa) => {
        d.courses[0].name = "Level 2 Something Else";
      },
      (d: typeof pfsa) => {
        d.source = "src-ifab-offside";
      },
      (d: typeof pfsa) => {
        d.author = "someone-else";
      },
    ]) {
      const d = structuredClone(pfsa);
      edit(d);
      expect(contentFileSha256("pfsa", d)).not.toBe(base);
    }
  });

  it("hashes a Watch Gym mission (08-15): status is ignored, any other edit moves it", () => {
    const base = contentFileSha256("watch-gym", mission);
    expect(base).toMatch(/^[a-f0-9]{64}$/);
    expect(contentFileSha256("watch-gym", { ...mission, status: "shipped" })).toBe(base);
    for (const edit of [
      (d: typeof mission) => {
        d.questions[0].answer.x = 99;
      },
      (d: typeof mission) => {
        d.questions[0].revealText = "Another reveal.";
      },
      (d: typeof mission) => {
        d.mission[0] = "Watch something else.";
      },
      (d: typeof mission) => {
        d.author = "someone-else";
      },
    ]) {
      const d = structuredClone(mission);
      edit(d);
      expect(contentFileSha256("watch-gym", d)).not.toBe(base);
    }
    expect(contentFileSha256("placement", mission)).not.toBe(base);
  });

  it("hashes a chapter wrap-up per chapter (08-19): another chapter's edit leaves it, its own edits move it", () => {
    const first = chapters.chapters[0];
    const base = chapterSha256(first);
    expect(base).toMatch(/^[a-f0-9]{64}$/);
    // Another chapter, with another title, lessons and end block, never touches this chapter's hash.
    const second = { ...structuredClone(first), id: "the-ball", title: "The ball", lessons: ["a"] };
    expect(chapterSha256(second)).not.toBe(base);
    const edited = structuredClone(chapters);
    edited.chapters.push(second);
    edited.chapters[1].end.task.prompt = "Another task.";
    expect(chapterSha256(edited.chapters[0])).toBe(base);
    // The concept list is not part of the wrap-up record; the title, lessons, author and end block are.
    expect(chapterSha256({ ...first, concepts: ["x"] })).toBe(base);
    for (const edit of [
      (c: typeof first) => {
        c.title = "The pitch 2";
      },
      (c: typeof first) => {
        c.lessons.push("a-new-lesson");
      },
      (c: typeof first) => {
        c.author = "someone-else";
      },
      (c: typeof first) => {
        c.end.task.prompt = "Another task.";
      },
      (c: typeof first) => {
        c.end.scout.modelAnswer[0].text = "Another point.";
      },
      (c: typeof first) => {
        c.end.scout.modelAnswer[0].sources = ["src-ifab-offside"];
      },
      (c: typeof first) => {
        c.end.missionId = "another-mission";
      },
    ]) {
      const d = structuredClone(first);
      edit(d);
      expect(chapterSha256(d)).not.toBe(base);
    }
    expect(contentFileSha256("chapters", { id: "x" })).not.toBe(
      contentFileSha256("pfsa", { id: "x" }),
    );
  });

  it("separates the kinds", () => {
    expect(contentFileSha256("placement", placement)).not.toBe(
      contentFileSha256("role-cards", placement),
    );
    expect(contentFileSha256("pfsa", pfsa)).not.toBe(contentFileSha256("placement", pfsa));
  });
});

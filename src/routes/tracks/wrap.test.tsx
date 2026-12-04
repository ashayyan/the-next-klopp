// @vitest-environment node
// The chapter wrap-up page (08-22, D-21..D-23, UI-SPEC E3): which chapter an address names, and the
// markup of a fresh, a finished, an unknown and a failed wrap-up. The build data is mocked; the page is
// rendered through a memory router with React's static markup (the repo has no DOM test environment),
// so the saving and the buttons are walked in tests/walker/wrap.spec.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  lessons: [] as unknown[],
  curriculum: { tracks: [] as unknown[] },
}));

vi.mock("../../content/lessons.ts", () => ({
  get lessons() {
    return state.lessons;
  },
  get curriculum() {
    return state.curriculum;
  },
  order: [],
  whatsNew: { schemaVersion: 1, entries: [] },
  buildDate: "2026-11-28",
  activities: { entries: [], conceptOrder: [], byTrack: {} },
  appTour: null,
}));

import type { ChaptersLoad } from "../../content/chapters.ts";
import { type WrapPageData, WrapPageView, wrapTarget } from "./WrapPage.tsx";

const END = {
  missionId: "wg-mission",
  task: { prompt: "In two sentences, say where he shot from." },
  scout: {
    prompt: "Which lines help a scout place a player?",
    modelAnswer: [
      { text: "The penalty area reaches 16.5 m.", sources: ["src-a"] },
      { text: "The goal area reaches 5.5 m.", sources: ["src-a"] },
    ],
  },
};
const chapter = (id: string, number: number, title: string, lessons: string[], end = true) => ({
  id,
  number,
  title,
  concepts: [`${id}-concept`],
  lessons,
  ...(end ? { end: END } : {}),
});
const loaded = (chapters: ReturnType<typeof chapter>[]): ChaptersLoad => ({
  kind: "loaded",
  chapters: {
    track: "t01-the-game",
    chapterCount: 6,
    chapters,
    sources: {
      "src-a": {
        id: "src-a",
        title: "Laws of the Game",
        publisher: "IFAB",
        type: "regulation",
        licence: null,
        url: "https://example.org/laws",
        as_of: "2026-07-01",
      },
    },
  },
});
const lesson = (id: string, part: string) => ({
  id,
  title: `Lesson ${id}`,
  track: "t01-the-game",
  chapter: part,
});

const PAGE = "/tracks/t01-the-game/part-a/chapters/the-pitch/wrap";
const data = (extra: Partial<WrapPageData> = {}): WrapPageData => ({
  chapters: loaded([
    chapter("the-pitch", 1, "The pitch", ["a", "b"]),
    chapter("the-ball", 2, "The ball", ["c"], false),
  ]),
  ends: {},
  notes: { explain: "", scout: "" },
  missions: null,
  ...extra,
});
const render = (page: WrapPageData, path = PAGE) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/tracks/:trackId/:partId/chapters/:chapterEndId/wrap"
          element={<WrapPageView data={page} />}
        />
      </Routes>
    </MemoryRouter>,
  );
const count = (html: string, needle: string) => html.split(needle).length - 1;

beforeEach(() => {
  state.curriculum = {
    tracks: [
      {
        id: "t01-the-game",
        number: 1,
        title: "The game",
        parts: [
          { letter: "A", chapter: "part-a", conceptCount: 4 },
          { letter: "B", chapter: "part-b", conceptCount: 2 },
        ],
      },
    ],
  };
  state.lessons = [
    lesson("a", "part-a"),
    lesson("b", "part-a"),
    lesson("c", "part-a"),
    lesson("z", "part-b"),
  ];
});

describe("wrapTarget (T-08-55)", () => {
  it("finds a chapter with a wrap-up in the named part", () => {
    const target = wrapTarget(
      loaded([chapter("the-pitch", 1, "The pitch", ["a"])]),
      "part-a",
      "the-pitch",
    );
    expect(target.kind).toBe("found");
  });

  it("is unknown for a chapter id the build does not have, a chapter without a wrap-up and no chapters module", () => {
    const chapters = loaded([chapter("the-pitch", 1, "The pitch", ["a"], false)]);
    expect(wrapTarget(chapters, "part-a", "the-pitch").kind).toBe("unknown");
    expect(wrapTarget(chapters, "part-a", "../etc").kind).toBe("unknown");
    expect(wrapTarget(null, "part-a", "the-pitch").kind).toBe("unknown");
  });

  it("is unknown when none of the chapter's lessons sits in the named part", () => {
    const chapters = loaded([chapter("the-pitch", 1, "The pitch", ["a"])]);
    expect(wrapTarget(chapters, "part-b", "the-pitch").kind).toBe("unknown");
  });

  it("reports a chunk that did not load as failed", () => {
    expect(wrapTarget({ kind: "failed" }, "part-a", "the-pitch").kind).toBe("failed");
  });

  it("names the next chapter only when it has lessons to open", () => {
    const withNext = loaded([
      chapter("the-pitch", 1, "The pitch", ["a"]),
      chapter("the-ball", 2, "The ball", ["c"], false),
    ]);
    const found = wrapTarget(withNext, "part-a", "the-pitch");
    expect(found.kind === "found" && found.next?.id).toBe("the-ball");
    const comingNext = loaded([
      chapter("the-pitch", 1, "The pitch", ["a"]),
      { ...chapter("the-ball", 2, "The ball", [], false), concepts: [] },
    ]);
    const last = wrapTarget(comingNext, "part-a", "the-pitch");
    expect(last.kind === "found" && last.next).toBeNull();
  });
});

describe("WrapPageView", () => {
  it("renders a fresh wrap-up: one h1, the label line, three numbered parts and one primary", () => {
    const html = render(data());
    expect(count(html, "<h1")).toBe(1);
    expect(html).toContain("Wrap-up: The pitch");
    expect(html).toContain("Chapter 1 of 6. About 5 min. Nothing here is scored.");
    expect(html).toMatch(/<h2[^>]*>1\. Watch one clip<\/h2>/);
    expect(html).toMatch(/<h2[^>]*>2\. Explain it in two sentences<\/h2>/);
    expect(html).toMatch(/<h2[^>]*>3\. What would a scout look for here\?<\/h2>/);
    expect(html).toContain("In two sentences, say where he shot from.");
    expect(html).toContain("Which lines help a scout place a player?");
    expect(count(html, "data-primary")).toBe(1);
    expect(html).toContain("Finish the wrap-up");
    expect(html).not.toContain("A model answer");
  });

  it("gives the two fields their labels, rows and limits, and starts them empty", () => {
    const html = render(data());
    expect(html).toMatch(/<label[^>]*>Your two sentences<\/label>/);
    expect(html).toMatch(/<label[^>]*>Your answer<\/label>/);
    expect(html).toMatch(
      /<textarea[^>]*rows="4"[^>]*maxLength="400"|<textarea[^>]*maxLength="400"[^>]*rows="4"/,
    );
    expect(html).toMatch(
      /<textarea[^>]*rows="3"[^>]*maxLength="300"|<textarea[^>]*maxLength="300"[^>]*rows="3"/,
    );
  });

  it("disables 'Show a model answer' until the scout field has text, and offers 'Show it without writing'", () => {
    const empty = render(data());
    expect(empty).toMatch(/<button[^>]*\sdisabled=""[^>]*>Show a model answer<\/button>/);
    expect(empty).toContain("Show it without writing");
    const written = render(data({ notes: { explain: "", scout: "The lines." } }));
    expect(written).not.toMatch(/<button[^>]*\sdisabled=""[^>]*>Show a model answer<\/button>/);
    expect(written).toContain("The lines.");
  });

  it("offers 'Say it out loud instead' and shows no timer", () => {
    const html = render(data());
    expect(html).toContain("Say it out loud instead");
    expect(html).not.toMatch(/timer|countdown|seconds left/i);
  });

  it("renders a finished wrap-up: saved sentences, the model answer open with its source chips, the done badge, no primary", () => {
    const html = render(
      data({
        ends: { "the-pitch": "2026-12-02T09:00:00.000Z" },
        notes: { explain: "He shot from the goal area.", scout: "Lines." },
      }),
    );
    expect(html).toContain("He shot from the goal area.");
    expect(html).toMatch(/<h3[^>]*>A model answer<\/h3>/);
    expect(html).toContain("The penalty area reaches 16.5 m.");
    expect(html).toContain("Yours may say it differently. Compare the ideas, not the words.");
    expect(count(html, "data-claim-meta")).toBeGreaterThanOrEqual(2);
    expect(html).toContain('data-badge="done"');
    expect(html).toContain("Chapter 1 wrapped up.");
    expect(count(html, "data-primary")).toBe(0);
    expect(html).not.toContain("Finish the wrap-up");
    expect(html).not.toContain("Show a model answer");
  });

  it("links to the next chapter's first lesson, or back to Track 1 after the last", () => {
    const done = { "the-pitch": "2026-12-02T09:00:00.000Z" };
    const html = render(data({ ends: done }));
    expect(html).toMatch(/<a[^>]*href="\/learn\/c"[^>]*>Next: Chapter 2: The ball<\/a>/);
    const last = render(
      data({ ends: done, chapters: loaded([chapter("the-pitch", 1, "The pitch", ["a", "b"])]) }),
    );
    expect(last).toMatch(/<a[^>]*href="\/tracks\/t01-the-game"[^>]*>Back to Track 1<\/a>/);
  });

  it("shows the clip error panel when the mission list did not load", () => {
    const html = render(data({ missions: null }));
    expect(html).toContain("The clip data didn’t load");
  });

  it("shows the not-found layout for an unknown chapter, a chapter of another part or an unknown track", () => {
    for (const path of [
      "/tracks/t01-the-game/part-a/chapters/nope/wrap",
      "/tracks/t01-the-game/part-b/chapters/the-pitch/wrap",
      "/tracks/t09-nope/part-a/chapters/the-pitch/wrap",
    ]) {
      const html = render(data(), path);
      expect(html, path).toContain("This chapter doesn’t exist. Pick one from Track 1.");
      expect(count(html, "<h1"), path).toBe(1);
      expect(html, path).not.toContain("Finish the wrap-up");
    }
  });

  it("shows a danger panel when the chapters chunk did not load", () => {
    const html = render(data({ chapters: { kind: "failed" } }));
    expect(html).toContain("The wrap-up didn’t load");
  });

  it("uses no streak or guilt wording in the words the learner reads", () => {
    const text = render(data()).replace(/<[^>]*>/g, " ");
    expect(text).not.toMatch(/streak|missed|overdue|behind|points earned/i);
    expect(text).toContain("Nothing here is scored.");
  });
});

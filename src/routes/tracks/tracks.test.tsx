// @vitest-environment node
// The track pages (05-UI-SPEC "Tracks", "Track", "Chapter"): the build data is mocked so the
// populated, coming-next, empty and unknown states are all covered. Rendered through a memory
// router with React's static markup (the repo has no DOM test environment).
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  lessons: [] as unknown[],
  order: [] as string[],
  curriculum: { tracks: [] as unknown[] },
  whatsNew: { schemaVersion: 1, entries: [] as unknown[] },
  buildDate: "2026-11-28",
}));

vi.mock("../../content/lessons.ts", () => ({
  get lessons() {
    return state.lessons;
  },
  get order() {
    return state.order;
  },
  get curriculum() {
    return state.curriculum;
  },
  get whatsNew() {
    return state.whatsNew;
  },
  get buildDate() {
    return state.buildDate;
  },
}));

import TracksPage from "./TracksPage.tsx";

const render = (path = "/tracks") =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/tracks" element={<TracksPage />} />
      </Routes>
    </MemoryRouter>,
  );
const count = (html: string, needle: string) => html.split(needle).length - 1;

const part = (letter: string, conceptCount: number) => ({
  letter,
  chapter: `part-${letter.toLowerCase()}`,
  conceptCount,
});
const lesson = (id: string, track: string, chapter: string, extra: object = {}) => ({
  id,
  title: `Lesson ${id}`,
  track,
  chapter,
  concepts: [],
  prerequisites: [],
  durationMin: 7,
  status: "shipped",
  fixture: false,
  ...extra,
});

beforeEach(() => {
  state.curriculum = {
    tracks: [
      { id: "t00-start-here", number: 0, title: "Start here", parts: [part("A", 3), part("B", 2)] },
      { id: "t01-the-game", number: 1, title: "The game", parts: [part("A", 4)] },
      {
        id: "t02-language-of-space",
        number: 2,
        title: "The language of space",
        parts: [part("A", 1)],
      },
    ],
  };
  state.lessons = [
    lesson("what-is-football", "t00-start-here", "part-a"),
    lesson("the-pitch", "t00-start-here", "part-a"),
  ];
  state.order = ["what-is-football", "the-pitch"];
  state.whatsNew = { schemaVersion: 1, entries: [] };
});

describe("TracksPage", () => {
  it("has one h1 'Tracks' and a context line with the counted number of tracks", () => {
    const html = render();
    expect(count(html, "<h1")).toBe(1);
    expect(html).toMatch(/<h1[^>]*tabindex="-1"[^>]*>Tracks<\/h1>/);
    expect(html).toContain(
      "3 tracks, from the laws of the game to running a club. Lessons ship one chapter at a time.",
    );
  });

  it("lists the ready track as one link row with the pluralised meta line", () => {
    const html = render();
    expect(html).toContain(">Ready to study</h2>");
    expect(html).toMatch(/<a[^>]*href="\/tracks\/t00-start-here"/);
    expect(html).toContain("Track 0. 2 lessons ready.");
    expect(html).not.toContain("No track has a lesson");
  });

  it("says '1 lesson ready' for a single lesson", () => {
    state.lessons = [lesson("what-is-football", "t00-start-here", "part-a")];
    expect(render()).toContain("Track 0. 1 lesson ready.");
  });

  it("lists the other tracks under 'Coming next' as plain rows: no link, not focusable", () => {
    const html = render();
    expect(html).toContain(">Coming next</h2>");
    const coming = html.slice(html.indexOf(">Coming next</h2>"));
    expect(coming).toContain("The game");
    expect(coming).toContain("Track 1");
    expect(coming).toContain("The language of space");
    expect(coming).not.toContain("<a");
    expect(coming).not.toContain("tabindex");
    expect(html).not.toMatch(/href="\/tracks\/t01-the-game"/);
    expect(count(html, '<a href="/tracks/')).toBe(1);
  });

  it("shows only the empty line and 'Coming next' when no track has a lesson", () => {
    state.lessons = [];
    const html = render();
    expect(html).toContain(
      "No track has a lesson in this build yet. Track 0, Start here, ships first.",
    );
    expect(html).not.toContain("Ready to study");
    expect(html).toContain(">Coming next</h2>");
    expect(count(html, 'data-list-row="plain"')).toBe(3);
  });

  it("leaves 'Coming next' out when every track has a lesson", () => {
    state.lessons = state.curriculum.tracks.map((t) =>
      lesson(`l-${(t as { id: string }).id}`, (t as { id: string }).id, "part-a"),
    );
    const html = render();
    expect(html).toContain(">Ready to study</h2>");
    expect(html).not.toContain("Coming next");
  });

  it("does not count a fixture lesson toward a track, and shows the fixtures group only when present", () => {
    state.lessons = [
      lesson("fx-one", "t01-the-game", "part-a", { fixture: true, title: "A fixture" }),
    ];
    const withFixture = render();
    expect(withFixture).toContain(">Test fixtures</h2>");
    expect(withFixture).toMatch(/<a[^>]*href="\/learn\/fx-one"/);
    expect(withFixture).toContain("Test fixture</span>");
    expect(withFixture).not.toContain("Ready to study");
    expect(withFixture).toContain("No track has a lesson in this build yet.");

    state.lessons = [lesson("what-is-football", "t00-start-here", "part-a")];
    expect(render()).not.toContain("Test fixtures");
  });

  it("is a list: an ordered list per group and no card or grid classes", () => {
    const html = render();
    const main = html.slice(html.indexOf("<main"));
    expect(main).toContain("<ol");
    expect(main).not.toMatch(/\bgrid\b/);
    expect(main).not.toMatch(/\brounded-/);
  });

  it("has the app bar with Tracks marked current and the main landmark", () => {
    const html = render();
    expect(html).toContain("<header");
    expect(html).toMatch(/<main[^>]*id="content"/);
    expect(html).toMatch(
      /<a[^>]*aria-current="page"[^>]*href="\/tracks"|<a[^>]*href="\/tracks"[^>]*aria-current="page"/,
    );
  });
});

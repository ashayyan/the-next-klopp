// @vitest-environment node
// What's new (05-UI-SPEC "What’s new"): entries newest first as articles with a dated heading and
// only the lesson links whose ids are in this build; an empty file shows the empty panel.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  lessons: [] as unknown[],
  whatsNew: { schemaVersion: 1, entries: [] as unknown[] },
}));

vi.mock("../content/lessons.ts", () => ({
  get lessons() {
    return state.lessons;
  },
  get whatsNew() {
    return state.whatsNew;
  },
  // The shell footer reads the tour lesson of the build; these tests build without it.
  appTour: null,
}));

// The generated build position is fixed here so the test does not move with the roadmap.
vi.mock("./whats-new/position.generated.ts", () => ({
  buildPosition: {
    phasesDone: 12,
    phasesTotal: 29,
    nextAtoms: [
      { id: "T01.3.1", title: "Fouls, cards and penalties", phase: "8.1" },
      { id: "T01.3.2", title: "Offside", phase: "8.1" },
      { id: "T01.4.1", title: "Positions and numbers", phase: "8.1" },
    ],
    chapterIds: ["the-pitch"],
  },
}));

import WhatsNewPage from "./whats-new.tsx";

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <WhatsNewPage />
    </MemoryRouter>,
  );
const count = (html: string, needle: string) => html.split(needle).length - 1;

beforeEach(() => {
  state.lessons = [
    { id: "what-is-football", title: "What is football?" },
    { id: "the-pitch", title: "The pitch" },
  ];
  state.whatsNew = {
    schemaVersion: 1,
    entries: [
      {
        date: "2026-11-20",
        title: "Older entry",
        summary: "An older summary.",
        lessonIds: ["the-pitch"],
      },
      {
        date: "2026-11-28",
        title: "The app is ready for lessons",
        summary: "Tracks, What’s new and the lesson player are in place.",
        lessonIds: [],
      },
    ],
  };
});

describe("WhatsNewPage", () => {
  it("has one focusable h1 and the context line", () => {
    const html = render();
    expect(count(html, "<h1")).toBe(1);
    expect(html).toMatch(/<h1[^>]*tabindex="-1"[^>]*>What’s new<\/h1>/);
    expect(html).toContain("New lessons and changes, newest first.");
  });

  it("lists entries newest first as articles with a time element and an h2 title", () => {
    const html = render();
    expect(count(html, "<article")).toBe(2);
    expect(html.indexOf("The app is ready for lessons")).toBeLessThan(html.indexOf("Older entry"));
    expect(html).toMatch(/<time[^>]*datetime="2026-11-28"[^>]*>28 November 2026<\/time>/i);
    expect(html).toMatch(/<h2[^>]*>The app is ready for lessons<\/h2>/);
    expect(html).toContain("Tracks, What’s new and the lesson player are in place.");
  });

  it("links only to lessons in this build and keeps the entry when an id is missing", () => {
    state.whatsNew = {
      schemaVersion: 1,
      entries: [
        {
          date: "2026-11-28",
          title: "Two lessons",
          summary: "s",
          lessonIds: ["what-is-football", "not-in-this-build"],
        },
      ],
    };
    const html = render();
    expect(html).toMatch(/<a[^>]*href="\/learn\/what-is-football"[^>]*>What is football\?<\/a>/);
    expect(html).not.toContain("not-in-this-build");
    expect(html).toContain("Two lessons");
  });

  it("separates entries with a 1 px rule and no card", () => {
    const main = render().slice(render().indexOf("<main"));
    expect(main).toContain("border-t");
    expect(main).toContain("border-control-border");
    expect(main).not.toMatch(/\brounded-/);
  });

  it("shows the empty panel with a way to the tracks when there are no entries", () => {
    state.whatsNew = { schemaVersion: 1, entries: [] };
    const html = render();
    expect(html).toContain("Nothing new yet");
    expect(html).toContain("When a lesson ships, it appears here with its date.");
    expect(html).toMatch(/<a[^>]*href="\/tracks"[^>]*>Browse the tracks<\/a>/);
    expect(count(html, "<article")).toBe(0);
  });

  it("shows where the build is and the next three atoms", () => {
    const html = render();
    expect(html).toMatch(/<h2[^>]*>Where the build is<\/h2>/);
    expect(html).toMatch(/12 of 29<\/span> phases done/);
    expect(html).toMatch(/<span[^>]*font-mono[^>]*>T01\.3\.1<\/span> Fouls, cards and penalties/);
    expect(count(html, "T01.4.1")).toBe(1);
    // The learner's own line is read after the first render, so the server markup has none.
    expect(html).not.toContain("ready for you in this build");
  });

  it("shows the kind, a mono atom id and the deep link of a build entry", () => {
    state.whatsNew = {
      schemaVersion: 1,
      entries: [
        {
          date: "2026-11-30",
          title: "Chapter 2 is ready",
          summary: "s",
          lessonIds: [],
          phase: "8",
          atom: "T01.2.1",
          kind: "chapter",
          href: "/tracks/t01-the-game/part-a",
        },
      ],
    };
    const html = render();
    const article = html.slice(html.indexOf("<article"));
    expect(article).toContain("<span>Chapter</span>");
    expect(article).toMatch(/<span[^>]*font-mono[^>]*>T01\.2\.1<\/span>/);
    expect(article).toMatch(/<a[^>]*href="\/tracks\/t01-the-game\/part-a"[^>]*>Go to /);
  });

  it("shows no kind, atom or link for an entry that has none", () => {
    const article = render().slice(render().indexOf("<article"));
    expect(article).not.toContain("T01.");
    expect(article).not.toContain("Go to ");
  });

  it("never links an external, protocol-relative or backslash href (T-14-01)", () => {
    for (const href of ["https://example.com/x", "//example.com/x", "/\\example.com", "/a b"]) {
      state.whatsNew = {
        schemaVersion: 1,
        entries: [{ date: "2026-11-30", title: "Bad link", summary: "s", lessonIds: [], href }],
      };
      const html = render();
      expect(html, href).toContain("Bad link");
      expect(html, href).not.toContain("Go to ");
      expect(html, href).not.toContain("example.com");
    }
  });

  it("has the app bar with What’s new marked current", () => {
    const html = render();
    expect(html).toContain("<header");
    expect(html).toMatch(/<main[^>]*id="content"/);
    const current = /<a[^>]*aria-current="page"[^>]*>/.exec(html)?.[0] ?? "";
    expect(current).toContain('href="/whats-new"');
  });
});

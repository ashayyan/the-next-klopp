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

  it("has the app bar with What’s new marked current", () => {
    const html = render();
    expect(html).toContain("<header");
    expect(html).toMatch(/<main[^>]*id="content"/);
    const current = /<a[^>]*aria-current="page"[^>]*>/.exec(html)?.[0] ?? "";
    expect(current).toContain('href="/whats-new"');
  });
});

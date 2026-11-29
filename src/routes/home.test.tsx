// @vitest-environment node
// Home (05-UI-SPEC "Home /"): one primary action in both states, no pitch. The lesson list is mocked
// so the populated and empty builds are both covered.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  lessons: [] as unknown[],
  order: [] as string[],
  conceptSummaries: {} as Record<string, string>,
}));

vi.mock("../content/lessons.ts", () => ({
  get lessons() {
    return state.lessons;
  },
  get order() {
    return state.order;
  },
  get conceptSummaries() {
    return state.conceptSummaries;
  },
}));

import HomePage from "./home.tsx";

const render = () =>
  renderToStaticMarkup(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>,
  );
const count = (html: string, needle: string) => html.split(needle).length - 1;

const first = {
  id: "what-is-football",
  title: "What is football?",
  track: "t00-start-here",
  chapter: "part-a",
  concepts: ["c-football"],
  prerequisites: [],
  durationMin: 7,
  status: "shipped",
  fixture: false,
};

describe("HomePage", () => {
  beforeEach(() => {
    state.lessons = [first];
    state.order = [first.id];
    state.conceptSummaries = {
      "c-football": "Two teams try to score. The goal counts when the ball crosses.",
    };
  });

  it("shows the next lesson as the h1 with one primary Start button", () => {
    const html = render();
    expect(html).toMatch(/<h1[^>]*tabindex="-1"[^>]*>What is football\?<\/h1>/);
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Start: What is football\?</);
  });

  it("gives the context line, the summary and both secondary links", () => {
    const html = render();
    expect(html).toContain("Next in the study order. Start here, part A. About 7 min.");
    expect(html).toContain("Two teams try to score. The goal counts when the ball crosses.");
    expect(html).toMatch(/<a[^>]*href="\/tracks"[^>]*>Browse the tracks<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/whats-new"[^>]*>What’s new<\/a>/);
  });

  it("has the app bar and the main landmark, and no pitch", () => {
    const html = render();
    expect(html).toContain("<header");
    expect(html).toMatch(/<main[^>]*id="content"/);
    expect(html).not.toContain("data-pitch");
  });

  it("shows the empty state when no lesson has shipped", () => {
    state.lessons = [{ ...first, status: "draft" }];
    const html = render();
    expect(html).toMatch(/<h1[^>]*>The first lesson is on its way<\/h1>/);
    expect(html).toContain(
      "Track 0, Start here, ships first. The tracks page shows what is coming next.",
    );
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Browse the tracks</);
    expect(html).not.toContain("Start:");
    expect(html).toMatch(/<a[^>]*href="\/whats-new"[^>]*>What’s new<\/a>/);
  });

  it("skips fixtures, so a fixtures-only build shows the empty state", () => {
    state.lessons = [{ ...first, fixture: true }];
    expect(render()).toContain("The first lesson is on its way");
  });
});

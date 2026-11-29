// @vitest-environment node
// Home (05-UI-SPEC "Home /", 06-UI-SPEC "Home /"): exactly one primary action in every case, no pitch.
// The lesson list is mocked so every case of the build is covered; the snapshot is passed in, as the
// route loader would hand it.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HomeSnapshot } from "../progress/homeSnapshot.ts";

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

import { HomeView } from "./home.tsx";

const snapshot = (over: Partial<HomeSnapshot> = {}): HomeSnapshot => ({
  status: "ready",
  today: "2026-12-10",
  progress: [],
  due: 0,
  counts: { thisMonth: 0, total: 0 },
  lastStudyDay: null,
  lastUnit: null,
  ...over,
});

const render = (over: Partial<HomeSnapshot> = {}) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <HomeView snapshot={snapshot(over)} />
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
  steps: [
    { id: "hook", stage: "hook" },
    { id: "see", stage: "see" },
    { id: "touch", stage: "touch" },
    { id: "predict", stage: "predict" },
  ],
};

const row = (over: Record<string, unknown> = {}) => ({
  lessonId: first.id,
  stepId: "predict",
  stage: "predict" as const,
  updatedAt: "2026-12-01T09:00:00.000Z",
  ...over,
});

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
    expect(count(html, "data-primary")).toBe(1);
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

  it("offers Resume for an unfinished lesson, with its rail label, screen and time left", () => {
    const html = render({ progress: [row()] });
    expect(html).toMatch(/<h1[^>]*>What is football\?<\/h1>/);
    expect(html).toContain("Predict, screen 4 of 4. About 2 min left.");
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Resume: What is football\?</);
    expect(html).not.toContain("Start:");
  });

  it("offers today's reviews when a card is due and no lesson is unfinished", () => {
    const html = render({ due: 4 });
    expect(html).toMatch(/<h1[^>]*>Today’s reviews<\/h1>/);
    expect(html).toContain("4 cards, about 2 min. One card at a time.");
    expect(html).toMatch(/data-variant="primary"[^>]*>Start today’s reviews</);
    expect(count(html, 'data-variant="primary"')).toBe(1);
  });

  it("says Nothing due today when every lesson is finished and no card is due", () => {
    const html = render({ progress: [row({ finishedAt: "2026-12-01T09:20:00.000Z" })] });
    expect(html).toMatch(/<h1[^>]*>Nothing due today<\/h1>/);
    expect(html).toContain(
      "Every lesson in this build is finished and no card is due. New lessons appear in What’s new.",
    );
    expect(html).toMatch(/data-variant="primary"[^>]*>Browse the tracks</);
    expect(count(html, 'data-variant="primary"')).toBe(1);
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

  it("starts the first unfinished fixture lesson in a fixtures build", () => {
    state.lessons = [{ ...first, fixture: true, status: "shippable" }];
    const html = render();
    expect(html).toMatch(/data-variant="primary"[^>]*>Start: What is football\?</);
  });

  it("wraps a 40-character title in the heading and the button", () => {
    const title = "A very long lesson title of forty chars!";
    expect(title).toHaveLength(40);
    state.lessons = [{ ...first, title }];
    const html = render({ progress: [row()] });
    expect(html).toContain(`>${title}</h1>`);
    expect(html).toContain(`Resume: ${title}`);
    expect(html).toContain("break-words");
  });
});

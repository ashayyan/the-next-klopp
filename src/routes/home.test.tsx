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
  headings: {} as Record<string, string>,
  tour: null as { id: string; title: string } | null,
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
  stepHeading: (_lessonId: string, stepId: string) => state.headings[stepId],
  // The shell footer and home read the tour lesson of the build; most tests build without it.
  get appTour() {
    return state.tour;
  },
}));

import { HomeView } from "./home.tsx";

const snapshot = (over: Partial<HomeSnapshot> = {}): HomeSnapshot => ({
  status: "ready",
  today: "2026-12-10",
  progress: [],
  due: 0,
  counts: { thisMonth: 0, total: 0 },
  session: null,
  lastStudyDay: null,
  lastUnit: null,
  placementStarted: false,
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
    state.tour = null;
    state.lessons = [first];
    state.order = [first.id];
    state.headings = { predict: "Which zone is the penalty area?" };
    state.conceptSummaries = {
      "c-football": "Two teams try to score. The goal counts when the ball crosses.",
    };
  });

  it("shows the next lesson as the h1 with one primary Start button", () => {
    const html = render();
    expect(html).toMatch(/<h1[^>]*tabindex="-1"[^>]*>What is football\?<\/h1>/);
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(count(html, "data-primary")).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Start here: what is football\?</);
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
    expect(html).toMatch(/data-variant="primary"[^>]*>Start here: what is football\?</);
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

  describe("recap", () => {
    const gap = (over: Partial<HomeSnapshot> = {}) =>
      render({ progress: [row()], lastStudyDay: "2026-12-08", ...over });

    it("replaces the plain case with the recap, its cue and the one primary", () => {
      const html = gap();
      expect(html).toMatch(/<h1[^>]*>Picking up from last time<\/h1>/);
      expect(html).toContain(
        "Last time: “What is football?”, Predict screen 4: “Which zone is the penalty area?”.",
      );
      expect(html).toMatch(/data-variant="primary"[^>]*>Resume: What is football\?</);
      expect(count(html, 'data-variant="primary"')).toBe(1);
      expect(html).not.toContain("About 2 min left");
    });

    it("says Welcome back from a week and never shows a number of days", () => {
      const html = gap({ lastStudyDay: "2026-12-01" });
      expect(html).toMatch(/<h1[^>]*>Welcome back<\/h1>/);
      expect(html).not.toMatch(/\b9 days|days away|missed|behind|catch up|overdue|streak/i);
    });

    it("shows no recap without a previous study day or with a study unit today", () => {
      expect(render({ progress: [row()], lastStudyDay: null })).not.toContain("data-recap");
      expect(gap({ lastStudyDay: "2026-12-10" })).not.toContain("data-recap");
    });

    it("offers 3 review cards when cards are due and nothing is unfinished", () => {
      const html = render({
        lastStudyDay: "2026-12-01",
        due: 5,
        lastUnit: { kind: "review", day: "2026-12-01", count: 4 },
      });
      expect(html).toContain("Last time: you reviewed 4 cards.");
      expect(html).toMatch(/data-variant="primary"[^>]*>Start with 3 review cards</);
    });
  });

  describe("short session button (D-35)", () => {
    it("is hidden, not disabled, when nothing qualifies", () => {
      const html = render({ session: null });
      expect(html).not.toContain("Short session");
      expect(html).not.toMatch(/ disabled(=|>|s)/);
    });

    const finished = row({ finishedAt: "2026-12-01T09:10:00.000Z" });

    it("is hidden until a lesson is finished, whatever a short session could offer", () => {
      for (const session of ["due", "clip", "lesson", "early"] as const) {
        const html = render({ session });
        expect(html, session).not.toContain("Short session");
        expect(html, session).not.toContain("data-session-button");
        expect(render({ session, progress: [row()] }), session).not.toContain("Short session");
      }
    });

    it("sits beside the one primary as a quiet button", () => {
      for (const session of ["due", "clip", "lesson", "early"] as const) {
        const html = render({ session, progress: [finished] });
        expect(html).toMatch(/data-variant="quiet"[^>]*>Short session, about 4 min</);
        expect(count(html, 'data-variant="primary"')).toBe(1);
      }
    });

    it("stays beside the primary on the recap card", () => {
      const html = render({
        session: "due",
        lastStudyDay: "2026-12-01",
        progress: [row(), row({ lessonId: "another", finishedAt: "2026-11-30T09:00:00.000Z" })],
      });
      expect(html).toContain("data-recap");
      expect(html).toContain("Short session, about 4 min");
      expect(count(html, 'data-variant="primary"')).toBe(1);
    });
  });

  describe("days summary", () => {
    it("is hidden while no day is learned", () => {
      expect(render()).not.toContain("Days learned");
    });

    it("shows the two figures and the Your progress link", () => {
      const html = render({ counts: { thisMonth: 3, total: 12 } });
      expect(html).toContain("Days learned this month: 3. In total: 12.");
      expect(html).toMatch(/<a[^>]*href="\/progress"[^>]*>Your progress<\/a>/);
    });
  });

  describe("first visit and Find your starting point (07-18, D-14, D-37)", () => {
    const tour = {
      ...first,
      id: "tour-lesson",
      title: "How this app works",
      concepts: ["c-tour"],
      durationMin: 5,
    };
    const loop = {
      ...first,
      id: "loop-lesson",
      title: "Loop lesson",
      concepts: ["c-loop"],
      prerequisites: ["tour-lesson"],
    };
    const finishedRow = (lessonId: string) =>
      row({ lessonId, finishedAt: "2026-12-01T09:20:00.000Z" });

    beforeEach(() => {
      state.tour = { id: tour.id, title: tour.title };
      state.lessons = [tour, loop];
      state.order = [tour.id, loop.id];
      state.conceptSummaries = {};
    });

    it("a fresh profile's one primary is Start here: how this app works, About 5 min", () => {
      const html = render();
      expect(html).toMatch(/<h1[^>]*>How this app works<\/h1>/);
      expect(html).toMatch(/data-variant="primary"[^>]*>Start here: how this app works</);
      expect(html).toContain("Next in the study order. Start here, part A. About 5 min.");
      expect(count(html, "data-primary")).toBe(1);
    });

    it("a fresh profile names the tour once as an action: no footer link and no Short session", () => {
      const html = render({ session: "lesson" });
      expect(html).not.toContain(`href="/learn/${tour.id}"`);
      expect(html).toContain(`href="/goals"`);
      expect(html).toContain(`href="/roles"`);
      expect(html).not.toContain("Short session");
      // Once the tour is finished the footer links back to it again.
      expect(render({ progress: [finishedRow(tour.id)] })).toContain(`href="/learn/${tour.id}"`);
    });

    it("after the tour with no placement part opened, home offers Find your starting point once", () => {
      const html = render({ progress: [finishedRow(tour.id)] });
      expect(html).toMatch(/<h1[^>]*>Find your starting point<\/h1>/);
      expect(html).toContain("4 short parts, about 3 min each. No score.");
      expect(html).toMatch(/data-variant="primary"[^>]*>Start part 1: The game</);
      expect(html).toContain('data-primary=""');
      expect(count(html, "data-primary")).toBe(1);
      expect(count(html, 'data-variant="primary"')).toBe(1);
    });

    it("once a part is opened, or the loop lesson is finished, home returns to its Phase 6 order", () => {
      const opened = render({ progress: [finishedRow(tour.id)], placementStarted: true });
      expect(opened).not.toContain("Find your starting point");
      expect(opened).toMatch(/data-variant="primary"[^>]*>Start here: loop lesson</);
      const looped = render({ progress: [finishedRow(tour.id), finishedRow(loop.id)] });
      expect(looped).not.toContain("Find your starting point");
    });

    it("with the store unreadable, home falls back to the Phase 6 order and shows the storage line", () => {
      const html = render({
        status: "unavailable",
        progress: [finishedRow(tour.id)],
        placementStarted: true,
      });
      expect(html).toContain("Progress can’t be saved in this window");
      expect(html).not.toContain("Find your starting point");
      expect(count(html, 'data-variant="primary"')).toBe(1);
    });

    it("the placement case builds no second primary and no nag text", () => {
      const html = render({ progress: [finishedRow(tour.id)] });
      expect(html).not.toMatch(/streak|overdue/i);
      expect(html).not.toContain("data-session-button");
    });
  });

  describe("storage errors", () => {
    it("says progress lasts until the window closes, and lessons still start", () => {
      const html = render({ status: "unavailable" });
      expect(html).toContain(
        "Progress can’t be saved in this window, so it lasts until you close it.",
      );
      expect(html).toMatch(/data-variant="primary"[^>]*>Start here: what is football\?</);
      expect(html).not.toContain('data-tone="danger"');
    });

    it("shows the one danger panel with Reload page when another tab updated the app", () => {
      const html = render({ status: "blocked", progress: [row()] });
      expect(html).toMatch(/<h1[^>]*>The app was updated in another tab<\/h1>/);
      expect(html).toContain("Close the other tabs of The Next Klopp, then reload this page.");
      expect(html).toContain('data-tone="danger"');
      expect(html).toMatch(/data-variant="primary"[^>]*>Reload page</);
      expect(count(html, 'data-variant="primary"')).toBe(1);
      expect(html).not.toContain("Resume:");
    });
  });
});

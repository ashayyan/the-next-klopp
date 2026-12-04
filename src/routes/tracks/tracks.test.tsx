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
  activities: {
    entries: [] as unknown[],
    conceptOrder: [] as string[],
    byTrack: {} as Record<string, unknown[]>,
  },
  chapters: null as unknown,
  ends: {} as Record<string, string>,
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
  get activities() {
    return state.activities;
  },
  appTour: null,
}));

import type { ChaptersLoad } from "../../content/chapters.ts";
import type { ChapterEndsDone } from "../../progress/chapterEnds.ts";
import type { ListProgress } from "../../progress/listProgress.ts";
import { ChapterPageView, groupByChapter } from "./ChapterPage.tsx";
import { type PlacementBadge, TrackPageView } from "./TrackPage.tsx";
import { TracksPageView } from "./TracksPage.tsx";

// The default exports read the route loader; the views take the same data as a prop.
const render = (path = "/tracks", progress?: ListProgress, placement: PlacementBadge = "none") =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/tracks" element={<TracksPageView progress={progress} />} />
        <Route
          path="/tracks/:trackId"
          element={<TrackPageView progress={progress} placement={placement} />}
        />
        <Route
          path="/tracks/:trackId/:chapterId"
          element={
            <ChapterPageView
              progress={progress}
              chapters={state.chapters as ChaptersLoad | null}
              ends={state.ends as ChapterEndsDone}
            />
          }
        />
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
  steps: [],
  quiz: [],
  durationMin: 7,
  status: "shipped",
  fixture: false,
  ...extra,
});

beforeEach(() => {
  state.chapters = null;
  state.ends = {};
  state.curriculum = {
    tracks: [
      { id: "t00-start-here", number: 0, title: "Start here", parts: [part("A", 3), part("B", 2)] },
      { id: "t01-the-game", number: 1, title: "The game", parts: [part("A", 4), part("B", 2)] },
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
  state.activities = {
    entries: [
      {
        id: "placement",
        title: "Find your starting point",
        route: "/start/placement",
        concept: "placement-diagnostic",
        durationMin: 12,
      },
      { id: "goals", title: "Your goals", route: "/goals", concept: "personal-goals-page" },
      { id: "role-map", title: "Role Map", route: "/roles", concept: "role-map" },
    ],
    conceptOrder: [
      "how-the-app-works",
      "personal-goals-page",
      "placement-diagnostic",
      "role-map",
      "the-lesson-loop",
    ],
    byTrack: {},
  };
});

describe("TracksPage", () => {
  it("has one h1 'Tracks' and a context line counting the tracks the map draws", () => {
    const html = render();
    expect(count(html, "<h1")).toBe(1);
    expect(html).toMatch(/<h1[^>]*tabindex="-1"[^>]*>Tracks<\/h1>/);
    // The count is the map's own (FLOORS, T00 to T46), never the shorter list of brief tracks.
    expect(count(html, "data-room=")).toBe(47);
    expect(html).toContain(
      "47 tracks, from the laws of the game to running a club. Lessons ship one chapter at a time.",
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

  it("draws the other tracks as rooms of the map with no link, not focusable (Phase 12)", () => {
    const html = render();
    expect(html).not.toContain("Coming next");
    const map = html.slice(
      html.indexOf('data-figure="tracks-map"'),
      html.indexOf(">Ready to study</h2>"),
    );
    const room = (code: string) =>
      map.slice(
        map.indexOf(`data-room="${code}"`),
        map.indexOf("</li>", map.indexOf(`data-room="${code}"`)),
      );
    expect(room("T01")).toContain("The game");
    expect(room("T02")).toContain("The language of space");
    expect(room("T02")).toContain("Coming later.");
    expect(room("T02")).not.toContain("<a");
    expect(room("T02")).not.toContain("tabindex");
    expect(html).not.toMatch(/href="\/tracks\/t01-the-game"/);
    // The ready track is a link twice (its row and its room on the map); no other track is.
    expect([...html.matchAll(/<a href="\/tracks\/([^"]+)"/g)].map((m) => m[1])).toEqual([
      "t00-start-here",
      "t00-start-here",
    ]);
  });

  it("shows only the empty line and the map with no room link when no track has a lesson", () => {
    state.lessons = [];
    const html = render();
    expect(html).toContain(
      "No track has a lesson in this build yet. Track 0, Start here, ships first.",
    );
    expect(html).not.toContain("Ready to study");
    expect(html).toContain('data-figure="tracks-map"');
    expect(count(html, "data-room=")).toBe(47);
    expect(count(html, '<a href="/tracks/')).toBe(0);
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

describe("TrackPage", () => {
  const at = (id: string) => render(`/tracks/${id}`);

  it("shows the breadcrumb, the h1 and the context line", () => {
    const html = at("t00-start-here");
    expect(html).toMatch(/<nav[^>]*aria-label="Breadcrumb"/);
    expect(html).toMatch(/<a[^>]*href="\/tracks"[^>]*>Tracks<\/a>/);
    expect(html).toMatch(/<span aria-current="page"[^>]*>Start here<\/span>/);
    expect(html).toMatch(/<h1[^>]*tabindex="-1"[^>]*>Start here<\/h1>/);
    expect(html).toContain("Track 0. 5 concepts in 2 parts.");
  });

  it("makes a part with lessons a link row and a part without one a plain row with the Coming next badge", () => {
    state.lessons = [
      lesson("l1", "t01-the-game", "part-a"),
      lesson("l2", "t01-the-game", "part-a"),
    ];
    const html = at("t01-the-game");
    expect(html).toMatch(/<a[^>]*href="\/tracks\/t01-the-game\/part-a"/);
    expect(html).toContain("2 lessons ready");
    expect(count(html, "/tracks/t01-the-game/part-")).toBe(1);
    const partB = html.slice(html.indexOf("Part B"));
    expect(partB).toContain("Coming next</span>");
    expect(html).not.toMatch(/href="\/tracks\/t01-the-game\/part-b"/);
  });

  it("says '1 concept in 1 part' for the smallest track", () => {
    state.lessons = [lesson("l1", "t02-language-of-space", "part-a")];
    const html = at("t02-language-of-space");
    expect(html).toContain("Track 2. 1 concept in 1 part.");
    expect(html).toContain("1 lesson ready");
  });

  it("shows the coming-next panel with two links and no primary button when the track has no lesson", () => {
    const html = at("t01-the-game");
    expect(html).toMatch(/<h1[^>]*>The game<\/h1>/);
    expect(html).toContain("This track is coming next");
    expect(html).toContain("Its lessons are still being built.");
    expect(html).toMatch(/<a[^>]*href="\/tracks"[^>]*>Browse the tracks<\/a>/);
    expect(html).toMatch(/<a[^>]*href="\/whats-new"[^>]*>What’s new<\/a>/);
    expect(count(html, 'data-variant="primary"')).toBe(0);
    expect(html).not.toContain("data-list-row");
    expect(html).not.toMatch(/href="\/tracks\/t01-the-game\//);
  });

  it("treats a fixture lesson as no lesson for the track", () => {
    state.lessons = [lesson("fx-one", "t01-the-game", "part-a", { fixture: true })];
    expect(at("t01-the-game")).toContain("This track is coming next");
  });

  it("shows the not-found layout naming an unknown id, as text", () => {
    const html = at("t99-none");
    expect(html).toMatch(/<h1[^>]*>No track called “t99-none”<\/h1>/);
    expect(html).toContain("This build has no track with that id. Pick one from the tracks list.");
    expect(html).toMatch(/data-variant="primary"[^>]*>Browse the tracks</);
    expect(at("%3Cimg%20src=x%3E")).not.toContain("<img");
  });
});

describe("Track 0 page (07-16, D-36)", () => {
  const at = (placement: PlacementBadge = "none", progress?: ListProgress) =>
    render("/tracks/t00-start-here", progress, placement);
  const hrefs = (html: string) =>
    [...html.matchAll(/data-list-row="link"[^>]*><a href="([^"]+)"/g)].map((m) => m[1]);
  const tour = (extra: object = {}) =>
    lesson("how-the-app-works", "t00-start-here", "part-a", {
      title: "How this app works",
      concepts: ["how-the-app-works"],
      ...extra,
    });
  const loop = lesson("the-lesson-loop", "t00-start-here", "part-a", {
    title: "The lesson loop",
    concepts: ["the-lesson-loop"],
  });
  beforeEach(() => {
    state.lessons = [loop, tour()];
    state.order = ["how-the-app-works", "the-lesson-loop"];
  });

  it("lists two lessons and three activities as one list in curriculum order", () => {
    const html = at();
    expect(count(html, 'data-list-row="link"')).toBe(5);
    expect(hrefs(html)).toEqual([
      "/learn/how-the-app-works",
      "/goals",
      "/start/placement",
      "/roles",
      "/learn/the-lesson-loop",
    ]);
    expect(count(html, "data-row-list")).toBe(1);
  });

  it("keeps the Phase 6 form of a lesson row and gives an activity row its two lines", () => {
    const html = at();
    expect(html).toContain("About 7 min");
    expect(html).toContain(">Find your starting point<");
    expect(html).toContain("Activity, 4 parts of about 3 min.");
    expect(count(html, ">Activity.<")).toBe(2);
    expect(html).toContain(">Your goals<");
    expect(html).toContain(">Role Map<");
  });

  it("says nothing about the placement before any answer", () => {
    const html = at("none");
    expect(html).not.toContain("In progress");
    expect(html).not.toContain("Finished");
  });

  it("shows In progress on the placement row after any answer, and Finished after all four parts", () => {
    const row = (html: string) => {
      const from = html.indexOf("/start/placement");
      return html.slice(from, html.indexOf("</li>", from));
    };
    expect(row(at("in-progress"))).toContain("In progress</span>");
    expect(row(at("finished"))).toContain("Finished</span>");
    // Only the placement row carries the badge.
    expect(count(at("in-progress"), "In progress")).toBe(1);
    expect(count(at("finished"), "Finished")).toBe(1);
  });

  it("never lets an activity change a lesson row or the lesson count", () => {
    const html = at("finished");
    const lessonRows = html.slice(html.indexOf("/learn/how-the-app-works"), html.indexOf("/goals"));
    expect(lessonRows).not.toContain("Finished");
    expect(render()).toContain("Track 0. 2 lessons ready.");
  });

  it("shows a started lesson's badge on its row with the activities listed around it", () => {
    const progress: ListProgress = {
      lessonProgress: [
        {
          lessonId: "how-the-app-works",
          lessonVersion: 1,
          stepId: "hook",
          stage: "hook",
          doneStepIds: [],
          startedAt: "2026-12-01T09:00:00.000Z",
          updatedAt: "2026-12-01T09:10:00.000Z",
        },
      ],
      cards: [],
      badges: [],
    };
    const html = at("none", progress);
    expect(html.slice(html.indexOf("/learn/how-the-app-works"), html.indexOf("/goals"))).toContain(
      "In progress</span>",
    );
  });

  it("keeps the coming-next panel before any Track 0 lesson is in the build, with no activity rows", () => {
    state.lessons = [];
    const html = at("in-progress");
    expect(html).toContain("This track is coming next");
    expect(html).not.toContain("data-list-row");
    expect(html).not.toContain("Find your starting point");
  });

  it("counts a fixture lesson as no lesson", () => {
    state.lessons = [lesson("fx-one", "t00-start-here", "part-a", { fixture: true })];
    expect(at()).toContain("This track is coming next");
  });

  it("lists the lessons alone when the build has no activities", () => {
    state.activities = { entries: [], conceptOrder: [], byTrack: {} };
    expect(hrefs(at())).toEqual(["/learn/the-lesson-loop", "/learn/how-the-app-works"]);
  });
});

describe("Track 4 page activities (08-14, D-34)", () => {
  const at = () => render("/tracks/t04-watch-gym");
  const hrefs = (html: string) =>
    [...html.matchAll(/data-list-row="link"[^>]*><a href="([^"]+)"/g)].map((m) => m[1]);
  const watchGym = { id: "watch-gym", title: "Watch Gym", route: "/watch-gym" };
  const intro = lesson("one-question-clips", "t04-watch-gym", "part-a", {
    title: "One question per clip",
  });

  beforeEach(() => {
    state.curriculum = {
      tracks: [
        { id: "t00-start-here", number: 0, title: "Start here", parts: [part("A", 3)] },
        { id: "t04-watch-gym", number: 4, title: "Watch Gym", parts: [part("A", 3)] },
      ],
    };
    state.activities = { ...state.activities, byTrack: { "t04-watch-gym": [watchGym] } };
  });

  it("lists the Watch Gym row under the intro lesson's part row, to /watch-gym", () => {
    state.lessons = [intro];
    const html = at();
    expect(hrefs(html)).toEqual(["/tracks/t04-watch-gym/part-a", "/watch-gym"]);
    expect(html).toContain(">Watch Gym<");
    expect(html).toContain("Activity, one clip at a time.");
    expect(count(html, "data-row-list")).toBe(1);
  });

  it("lists the row under the coming-next panel while the track has no lesson", () => {
    state.lessons = [];
    const html = at();
    expect(html).toContain("This track is coming next");
    expect(hrefs(html)).toEqual(["/watch-gym"]);
    expect(html).toContain("Activity, one clip at a time.");
  });

  it("shows no activity row on a track without a file, and none on the Track 0 page", () => {
    state.lessons = [intro, lesson("the-lesson-loop", "t00-start-here", "part-a")];
    state.activities = { ...state.activities, byTrack: {} };
    // The app bar's own Watch Gym link is not a list row.
    expect(hrefs(at())).toEqual(["/tracks/t04-watch-gym/part-a"]);
    state.activities = { ...state.activities, byTrack: { "t04-watch-gym": [watchGym] } };
    expect(hrefs(render("/tracks/t00-start-here"))).not.toContain("/watch-gym");
  });

  it("leaves the Track 0 rows and the track count as they were", () => {
    state.lessons = [intro, lesson("the-lesson-loop", "t00-start-here", "part-a")];
    expect(at()).toContain("Track 4. 3 concepts in 1 part.");
  });
});

describe("ChapterPage", () => {
  const at = (track: string, chapter: string) => render(`/tracks/${track}/${chapter}`);

  beforeEach(() => {
    state.lessons = [
      lesson("the-pitch", "t00-start-here", "part-a", { title: "The pitch", durationMin: 6 }),
      lesson("what-is-football", "t00-start-here", "part-a", {
        title: "What is football?",
        durationMin: 7,
      }),
    ];
    state.order = ["what-is-football", "the-pitch"];
  });

  it("lists the lessons in study order as links to /learn with the time, under the breadcrumb and h1", () => {
    const html = at("t00-start-here", "part-a");
    expect(html).toMatch(/<h1[^>]*tabindex="-1"[^>]*>Start here, part A<\/h1>/);
    expect(html).toContain("2 lessons. About 13 min in total.");
    expect(html.indexOf("What is football?")).toBeLessThan(html.indexOf("The pitch"));
    expect(html).toMatch(/<a[^>]*href="\/learn\/what-is-football"/);
    expect(html).toContain("About 7 min");
    expect(html).toMatch(/<span aria-current="page"[^>]*>Part A<\/span>/);
    expect(html).toMatch(/<a[^>]*href="\/tracks\/t00-start-here"[^>]*>Start here<\/a>/);
  });

  it("says '1 lesson' for a single lesson", () => {
    state.lessons = [lesson("the-pitch", "t00-start-here", "part-a", { durationMin: 6 })];
    state.order = ["the-pitch"];
    expect(at("t00-start-here", "part-a")).toContain("1 lesson. About 6 min in total.");
  });

  it("shows the ink New badge only for a lesson in an entry dated within 14 days of the build date", () => {
    state.whatsNew = {
      schemaVersion: 1,
      entries: [
        { date: "2026-11-20", title: "t", summary: "s", lessonIds: ["what-is-football"] },
        { date: "2026-10-01", title: "old", summary: "s", lessonIds: ["the-pitch"] },
      ],
    };
    const html = at("t00-start-here", "part-a");
    expect(count(html, 'data-badge="new"')).toBe(1);
    const firstRow = html.slice(html.indexOf("What is football?"), html.indexOf("The pitch"));
    expect(firstRow).toContain('data-badge="new"');
    expect(html).toContain(">New</span>");
  });

  it("counts exactly 14 days as new and 15 days as not new", () => {
    const entry = (date: string) => ({
      schemaVersion: 1,
      entries: [{ date, title: "t", summary: "s", lessonIds: ["the-pitch"] }],
    });
    state.whatsNew = entry("2026-11-14");
    expect(at("t00-start-here", "part-a")).toContain('data-badge="new"');
    state.whatsNew = entry("2026-11-13");
    expect(at("t00-start-here", "part-a")).not.toContain('data-badge="new"');
  });

  it("shows the dev status badge for a draft lesson in the dev build", () => {
    state.lessons = [lesson("the-pitch", "t00-start-here", "part-a", { status: "draft" })];
    state.order = ["the-pitch"];
    expect(at("t00-start-here", "part-a")).toContain(">Draft</span>");
  });

  it("closes the list with the more-coming line only while some concept has no lesson", () => {
    expect(at("t00-start-here", "part-a")).toContain("More lessons in this part are coming next.");
    // IN-11: two lessons that cover all three concepts of the part leave nothing to come.
    state.lessons = [
      lesson("what-is-football", "t00-start-here", "part-a", { concepts: ["c1", "c2"] }),
      lesson("the-pitch", "t00-start-here", "part-a", { concepts: ["c3"] }),
    ];
    expect(at("t00-start-here", "part-a")).not.toContain("More lessons in this part");
    // Two lessons, but only two of the three concepts covered: more is still coming.
    state.lessons = [
      lesson("what-is-football", "t00-start-here", "part-a", { concepts: ["c1"] }),
      lesson("the-pitch", "t00-start-here", "part-a", { concepts: ["c1", "c2"] }),
    ];
    expect(at("t00-start-here", "part-a")).toContain("More lessons in this part are coming next.");
  });

  it("shows the empty panel with a way back for a part with no lesson", () => {
    const html = at("t00-start-here", "part-b");
    expect(html).toContain("This part is coming next");
    expect(html).toContain("No lesson in this part has shipped yet.");
    expect(html).toMatch(/<a[^>]*href="\/tracks\/t00-start-here"[^>]*>Back to Start here<\/a>/);
    expect(count(html, 'data-variant="primary"')).toBe(0);
  });

  it("does not count a fixture lesson in its part", () => {
    state.lessons = [lesson("fx-one", "t00-start-here", "part-a", { fixture: true })];
    expect(at("t00-start-here", "part-a")).toContain("This part is coming next");
  });

  it("shows the not-found layout for an unknown part, naming the track, and for an unknown track", () => {
    const part404 = at("t00-start-here", "part-z");
    expect(part404).toMatch(/<h1[^>]*>No part called “part-z” in Start here<\/h1>/);
    expect(part404).toMatch(/data-variant="primary"[^>]*>Back to Start here</);
    expect(at("t99-none", "part-a")).toMatch(/<h1[^>]*>No track called “t99-none”<\/h1>/);
  });
});

// PROG-03 list rows (06-17): the badge and the ring come from the loader data; nothing for a lesson
// that was not started.
describe("list progress", () => {
  const savedRow = (lessonId: string, finished: boolean) => ({
    lessonId,
    lessonVersion: 1,
    stepId: "hook",
    stage: "hook" as const,
    doneStepIds: [],
    startedAt: "2026-12-01T09:00:00.000Z",
    updatedAt: "2026-12-01T09:10:00.000Z",
    ...(finished ? { finishedAt: "2026-12-02T09:00:00.000Z" } : {}),
  });
  const cardFor = (lessonId: string, itemId: string, stability: number) => ({
    cardId: `${lessonId}/${itemId}`,
    lessonId,
    itemId,
    itemType: "choice" as const,
    track: "t00-start-here",
    chapter: "part-a",
    skills: [],
    modelVersion: "FSRS-6" as const,
    dueDay: "2026-12-20",
    fsrs: {
      stability,
      difficulty: 5,
      state: 2,
      scheduleStatus: "review" as const,
      dueAt: "2026-12-20T12:00:00.000Z",
      lastReviewAt: "2026-12-10T12:00:00.000Z",
      reps: 3,
      lapses: 0,
      scheduledDays: 10,
      learningStep: 0,
    },
  });
  const asked = {
    steps: [
      { id: "s1", stage: "lock-in", interaction: { id: "quiz-choice", props: { itemId: "q1" } } },
      { id: "s2", stage: "lock-in", interaction: { id: "quiz-choice", props: { itemId: "q2" } } },
    ],
    quiz: [{ id: "q1" }, { id: "q2" }],
  };
  const progress = (over: Partial<ListProgress>): ListProgress => ({
    lessonProgress: [],
    cards: [],
    badges: [],
    ...over,
  });

  beforeEach(() => {
    state.lessons = [
      lesson("what-is-football", "t00-start-here", "part-a", {
        title: "What is football?",
        ...asked,
      }),
      lesson("the-pitch", "t00-start-here", "part-a", { title: "The pitch" }),
    ];
    state.order = ["what-is-football", "the-pitch"];
  });

  const chapter = "/tracks/t00-start-here/part-a";

  it("shows nothing extra on rows when nothing was started", () => {
    const html = render(chapter, progress({}));
    expect(html).not.toContain("Finished");
    expect(html).not.toContain("In progress");
    expect(html).not.toContain("data-progress-ring");
  });

  it("shows Finished and the compact ring with the secure count for a lesson with cards", () => {
    const html = render(
      chapter,
      progress({
        lessonProgress: [savedRow("what-is-football", true)],
        cards: [cardFor("what-is-football", "q1", 40), cardFor("what-is-football", "q2", 2)],
      }),
    );
    expect(html).toContain('data-badge="done"');
    expect(html).toContain("Finished</span>");
    expect(html).toContain("1 of 2 cards secure");
    expect(count(html, "data-progress-ring")).toBe(1);
    expect(html).not.toContain("In progress");
  });

  it("shows In progress for a started lesson, and the badge without a ring when it has no cards", () => {
    const html = render(chapter, progress({ lessonProgress: [savedRow("the-pitch", false)] }));
    expect(html).toContain("In progress</span>");
    expect(html).not.toContain("data-progress-ring");
    expect(html).not.toContain("cards secure");
  });

  it("writes the Tracks ready row with the finished count and the Track finished badge when earned", () => {
    const none = render("/tracks", progress({}));
    expect(none).toContain("Track 0. 2 lessons ready. 0 finished.");
    expect(none).not.toContain("Track finished");
    const one = render("/tracks", progress({ lessonProgress: [savedRow("the-pitch", true)] }));
    expect(one).toContain("Track 0. 2 lessons ready. 1 finished.");
    expect(one).not.toContain("Track finished");
    const both = render(
      "/tracks",
      progress({
        lessonProgress: [savedRow("the-pitch", true), savedRow("what-is-football", true)],
      }),
    );
    expect(both).toContain("Track 0. 2 lessons ready. 2 finished.");
    expect(both).toContain("Track finished</span>");
  });

  it("keeps a stored Track finished badge when a lesson shipped later is not finished", () => {
    const html = render(
      "/tracks",
      progress({
        lessonProgress: [savedRow("the-pitch", true)],
        badges: [
          {
            key: "badge:t00-start-here",
            value: { earnedAt: "2026-12-02T09:00:00.000Z", lessonIds: ["the-pitch"] },
          },
        ],
      }),
    );
    expect(html).toContain("Track finished</span>");
  });

  it("shows the fixture group rows with the same badge and ring", () => {
    state.lessons = [
      lesson("fx-one", "t01-the-game", "part-a", { fixture: true, title: "A fixture", ...asked }),
    ];
    const html = render(
      "/tracks",
      progress({
        lessonProgress: [savedRow("fx-one", true)],
        cards: [cardFor("fx-one", "q1", 40)],
      }),
    );
    const group = html.slice(html.indexOf(">Test fixtures</h2>"));
    expect(group).toContain("Finished</span>");
    expect(group).toContain("1 of 2 cards secure");
  });
});

// Track 1 chapters on the part page (08-10, D-02, D-04, UI-SPEC E2): the chapters module is handed to
// the view as a prop, as the route loader does.
describe("ChapterPage with chapters", () => {
  const at = (track: string, chapter: string) => render(`/tracks/${track}/${chapter}`);
  const entry = (id: string, number: number, title: string, lessons: string[]) => ({
    id,
    number,
    title,
    concepts: lessons.length > 0 ? [`${id}-concept`] : [],
    lessons,
  });
  const loaded = (chapters: ReturnType<typeof entry>[]) => ({
    kind: "loaded" as const,
    chapters: { track: "t01-the-game", chapterCount: 6, chapters },
  });

  beforeEach(() => {
    state.lessons = [
      lesson("pitch-dimensions", "t01-the-game", "part-a", {
        title: "How big is a pitch?",
        durationMin: 7,
      }),
      lesson("pitch-lines", "t01-the-game", "part-a", { title: "The lines", durationMin: 5 }),
      lesson("loose-one", "t01-the-game", "part-a", { title: "Loose lesson", durationMin: 4 }),
    ];
    state.order = ["pitch-dimensions", "pitch-lines", "loose-one"];
    state.chapters = loaded([
      entry("the-pitch", 1, "The pitch", ["pitch-dimensions", "pitch-lines"]),
    ]);
  });

  it("shows 'Chapter {n}: {title}' as an h2 with the label line and the rows in chapter order", () => {
    state.order = ["loose-one", "pitch-lines", "pitch-dimensions"];
    const html = at("t01-the-game", "part-a");
    expect(count(html, "<h1")).toBe(1);
    expect(html).toMatch(/<h2[^>]*>Chapter 1: The pitch<\/h2>/);
    expect(html).toContain("2 lessons, about 12 min.");
    // The chapter lists its lessons in chapters.json order, not the study order of the build.
    expect(html.indexOf("How big is a pitch?")).toBeLessThan(html.indexOf("The lines"));
    expect(html).toMatch(/<a[^>]*href="\/learn\/pitch-dimensions"/);
    expect(count(html, "<section")).toBe(1);
  });

  it("says '1 lesson' for a chapter with one lesson", () => {
    state.chapters = loaded([entry("the-pitch", 1, "The pitch", ["pitch-dimensions"])]);
    expect(at("t01-the-game", "part-a")).toContain("1 lesson, about 7 min.");
  });

  it("puts lessons of the part that sit in no chapter after the sections, as plain rows of links", () => {
    const html = at("t01-the-game", "part-a");
    expect(html.indexOf("Loose lesson")).toBeGreaterThan(html.indexOf("The lines"));
    expect(html).toMatch(/<a[^>]*href="\/learn\/loose-one"/);
    expect(html).not.toMatch(/<h2[^>]*>[^<]*Loose/);
  });

  it("shows 'Coming next' on the first chapter with no lesson only: its h2, the neutral badge, no rows", () => {
    state.chapters = loaded([
      entry("the-pitch", 1, "The pitch", ["pitch-dimensions", "pitch-lines"]),
      entry("the-ball", 2, "The ball", []),
    ]);
    const html = at("t01-the-game", "part-a");
    const next = html.slice(html.indexOf('data-chapter="the-ball"'));
    expect(next).toMatch(/<h2[^>]*>Chapter 2: The ball<\/h2>/);
    expect(next).toContain('data-badge="neutral"');
    expect(next.slice(0, next.indexOf("</section>"))).toContain("Coming next");
    expect(next.slice(0, next.indexOf("</section>"))).not.toContain("<ol");
    expect(next.slice(0, next.indexOf("</section>"))).not.toContain("<a");
    expect(count(html, "Coming next")).toBe(1);
    // Nothing counts down or promises a date.
    expect(html).not.toMatch(/\bin \d+ (days|weeks)\b|\bsoon\b|\bby \w+ \d{4}\b/i);
  });

  it("leaves a chapter of another part out of this part's page, and lists no chapter without rows", () => {
    state.lessons = [lesson("other", "t01-the-game", "part-b", { title: "Part B lesson" })];
    state.order = ["other"];
    state.chapters = loaded([entry("the-pitch", 1, "The pitch", ["pitch-dimensions"])]);
    const html = at("t01-the-game", "part-a");
    expect(html).not.toContain("Chapter 1: The pitch");
    expect(html).toContain("This part is coming next");
  });

  it("separates the sections with a rule and 32 px, without cards or grids", () => {
    state.chapters = loaded([
      entry("the-pitch", 1, "The pitch", ["pitch-dimensions"]),
      entry("the-ball", 2, "The ball", ["pitch-lines"]),
    ]);
    const main = at("t01-the-game", "part-a");
    expect(count(main, "<section")).toBe(2);
    expect(main).toContain("mt-8 border-t border-control-border pt-8");
    const sections = main.slice(main.indexOf("<section"), main.indexOf("</main>"));
    expect(sections).not.toMatch(/\bgrid\b|rounded-(md|lg|xl)|shadow/);
  });

  it("shows the error panel when the chapters module did not load, with one h1 and a way back", () => {
    state.chapters = { kind: "failed" };
    const html = at("t01-the-game", "part-a");
    expect(count(html, "<h1")).toBe(1);
    expect(html).toContain("The chapter list didn’t load");
    expect(html).toContain(
      "Reload the page. If it happens again, run npm run validate and read its message.",
    );
    expect(html).not.toContain("<section data-chapter");
    expect(html).toMatch(/<a[^>]*href="\/tracks\/t01-the-game"[^>]*>Back to The game<\/a>/);
  });

  it("renders the plain list for a track without a chapters file, exactly as before", () => {
    state.chapters = null;
    state.lessons = [lesson("what-is-football", "t00-start-here", "part-a", { durationMin: 7 })];
    state.order = ["what-is-football"];
    const html = at("t00-start-here", "part-a");
    expect(html).toContain("1 lesson. About 7 min in total.");
    expect(html).not.toContain("<section");
    expect(html).not.toMatch(/<h2/);
    expect(count(html, "data-row-list")).toBe(1);
  });

  describe("the wrap-up row (08-22, D-21, UI-SPEC E2)", () => {
    const END = {
      missionId: "wg-mission",
      task: { prompt: "Say it." },
      scout: { prompt: "Look for what?", modelAnswer: [] },
    };
    const withEnd = (e: ReturnType<typeof entry>) => ({ ...e, end: END });
    const finishedRow = (lessonId: string) => ({
      lessonId,
      lessonVersion: 1,
      stepId: "s",
      stage: "reveal",
      doneStepIds: ["s"],
      startedAt: "2026-12-01T09:00:00.000Z",
      updatedAt: "2026-12-01T09:20:00.000Z",
      finishedAt: "2026-12-01T09:20:00.000Z",
    });
    const finishedProgress = (...ids: string[]) =>
      ({
        lessonProgress: ids.map(finishedRow),
        cards: [],
        badges: [],
      }) as unknown as ListProgress;
    const WRAP_HREF = "/tracks/t01-the-game/part-a/chapters/the-pitch/wrap";

    beforeEach(() => {
      state.chapters = loaded([
        withEnd(entry("the-pitch", 1, "The pitch", ["pitch-dimensions", "pitch-lines"])),
      ]);
    });

    it("ends a chapter that has a wrap-up with a link row 'Wrap-up: {title}' after its lessons", () => {
      const html = at("t01-the-game", "part-a");
      const section = html.slice(html.indexOf("<section"), html.indexOf("</section>"));
      expect(section).toContain("Wrap-up: The pitch");
      expect(section).toMatch(new RegExp(`<a[^>]*href="${WRAP_HREF}"`));
      expect(section.indexOf("Wrap-up: The pitch")).toBeGreaterThan(section.indexOf("The lines"));
      expect(count(section, "data-wrap-row")).toBe(1);
    });

    it("adds 'Best after the chapter’s lessons.' while a lesson is unfinished, and drops it once all are finished", () => {
      const before = at("t01-the-game", "part-a");
      expect(before).toContain(
        "A clip, two sentences and a scout question. About 5 min. Best after the chapter’s lessons.",
      );
      const after = render(
        "/tracks/t01-the-game/part-a",
        finishedProgress("pitch-dimensions", "pitch-lines"),
      );
      expect(after).toContain("A clip, two sentences and a scout question. About 5 min.<");
      expect(after).not.toContain("Best after the chapter");
    });

    it("is never locked: the link opens whatever is finished, and nothing is disabled or aria-disabled", () => {
      const html = at("t01-the-game", "part-a");
      const row = html.slice(html.indexOf("data-wrap-row"), html.indexOf("</section>"));
      expect(row).toMatch(/<a[^>]*href=/);
      expect(row).not.toMatch(/aria-disabled|disabled|locked/i);
    });

    it("shows the done badge 'Finished' once the wrap-up is finished, and not before", () => {
      const before = at("t01-the-game", "part-a");
      const rowBefore = before.slice(before.indexOf("data-wrap-row"), before.indexOf("</section>"));
      expect(rowBefore).not.toContain("Finished");
      state.ends = { "the-pitch": "2026-12-02T09:00:00.000Z" };
      const after = at("t01-the-game", "part-a");
      const row = after.slice(after.indexOf("data-wrap-row"), after.indexOf("</section>"));
      expect(row).toContain('data-badge="done"');
      expect(row).toContain("Finished");
    });

    it("shows no wrap-up row for a chapter the build carries without a wrap-up", () => {
      state.chapters = loaded([entry("the-pitch", 1, "The pitch", ["pitch-dimensions"])]);
      const html = at("t01-the-game", "part-a");
      expect(html).not.toContain("Wrap-up");
      expect(html).not.toContain("data-wrap-row");
    });

    it("lists fixture lessons that a fixture chapter names, and keeps them out of the plain rows", () => {
      state.lessons = [
        lesson("fx-one", "t01-the-game", "part-a", { title: "Fixture one", fixture: true }),
        lesson("fx-two", "t01-the-game", "part-a", { title: "Fixture two", fixture: true }),
      ];
      state.order = ["fx-one", "fx-two"];
      state.chapters = loaded([
        withEnd(entry("fx-chapter", 1, "Fixture chapter", ["fx-one", "fx-two"])),
      ]);
      const html = at("t01-the-game", "part-a");
      expect(html).toContain("2 lessons, about 14 min.");
      expect(html).toContain("Fixture one");
      expect(html).toContain("Wrap-up: Fixture chapter");
      expect(count(html, 'aria-label="More lessons"')).toBe(0);
    });
  });

  it("groups lessons by chapter: unknown ids drop out, nothing is listed twice", () => {
    const rows = [
      lesson("a", "t01-the-game", "part-a"),
      lesson("b", "t01-the-game", "part-a"),
    ] as unknown as Parameters<typeof groupByChapter>[1];
    const { sections, rest } = groupByChapter(
      [entry("one", 1, "One", ["a", "gone"]), entry("two", 2, "Two", [])],
      rows,
    );
    expect(sections.map((s) => [s.chapter.id, s.rows.map((r) => r.id)])).toEqual([
      ["one", ["a"]],
      ["two", []],
    ]);
    expect(rest.map((r) => r.id)).toEqual(["b"]);
  });
});

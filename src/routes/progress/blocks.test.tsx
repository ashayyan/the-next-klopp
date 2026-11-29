// 06-14: the blocks of the Tracks section and how a block reads. Rings come from lock-in questions of
// the lessons in the build, fixtures stay in their own block, and the page says "Not started." for a
// part with no cards.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CardRow } from "../../progress/schema.ts";
import { type BlockLesson, buildTrackBlocks } from "./blocks.ts";
import { partLine, partMeterName, TrackProgressRow } from "./TrackProgressRow.tsx";

const AT = new Date("2026-12-10T06:00:00.000Z");

function lesson(id: string, chapter: string, items: string[], fixture = false): BlockLesson {
  return {
    id,
    title: id,
    track: "t01-the-game",
    chapter,
    durationMin: 5,
    status: "shipped",
    fixture,
    quiz: items.map((item) => ({ id: item, type: "choice" })) as BlockLesson["quiz"],
    steps: items.map((item) => ({
      id: `lock-${item}`,
      stage: "lock-in",
      interaction: { id: "quiz-choice", props: { itemId: item } },
    })) as unknown as BlockLesson["steps"],
  };
}

const curriculum = {
  tracks: [
    {
      id: "t01-the-game",
      number: 1,
      title: "The game",
      parts: [
        { letter: "A", chapter: "part-a", conceptCount: 3 },
        { letter: "B", chapter: "part-b", conceptCount: 2 },
      ],
    },
    {
      id: "t02-tactics",
      number: 2,
      title: "Tactics",
      parts: [{ letter: "A", chapter: "part-a", conceptCount: 3 }],
    },
  ],
};

function card(lessonId: string, itemId: string, stability: number): CardRow {
  return {
    cardId: `${lessonId}/${itemId}`,
    lessonId,
    itemId,
    itemType: "choice",
    track: "t01-the-game",
    chapter: "part-a",
    skills: [],
    modelVersion: "FSRS-6",
    dueDay: "2026-12-20",
    fsrs: {
      stability,
      difficulty: 5,
      state: 2,
      scheduleStatus: "review",
      dueAt: "2026-12-20T12:00:00.000Z",
      lastReviewAt: "2026-12-10T12:00:00.000Z",
      reps: 2,
      lapses: 0,
      scheduledDays: 10,
      learningStep: 0,
    },
  };
}

const base = {
  curriculum,
  order: ["l-a1", "l-a2", "l-b1", "fx-one"],
  badges: [],
  at: AT,
};

describe("buildTrackBlocks", () => {
  const lessons = [
    lesson("l-a1", "part-a", ["q1", "q2", "q3"]),
    lesson("l-a2", "part-a", ["q1", "q2"]),
    lesson("l-b1", "part-b", ["q1"]),
  ];

  it("makes one block per track with a lesson, with a part row per part that has lessons", () => {
    const cards = [card("l-a1", "q1", 30), card("l-a1", "q2", 30), card("l-a2", "q1", 3)];
    const blocks = buildTrackBlocks({ ...base, lessons, finished: new Set(["l-a1"]), cards });
    expect(blocks.map((b) => b.id)).toEqual(["t01-the-game"]);
    const [block] = blocks;
    expect(block?.parts.map((p) => [p.letter, p.counts])).toEqual([
      ["A", { s: 2, l: 1, c: 5 }],
      ["B", { s: 0, l: 0, c: 1 }],
    ]);
    expect(block?.badge).toMatchObject({ finished: 1, total: 3, earned: false });
  });

  it("earns the track badge when every lesson is finished", () => {
    const [block] = buildTrackBlocks({
      ...base,
      lessons,
      finished: new Set(["l-a1", "l-a2", "l-b1"]),
      cards: [],
    });
    expect(block?.badge.earned).toBe(true);
    expect(block?.badge.update?.key).toBe("badge:t01-the-game");
  });

  it("groups fixture lessons apart in a Test fixtures block that never counts toward a track", () => {
    const withFixture = [...lessons, lesson("fx-one", "part-a", ["q1", "q2"], true)];
    const blocks = buildTrackBlocks({
      ...base,
      lessons: withFixture,
      finished: new Set(["fx-one"]),
      cards: [],
    });
    expect(blocks.map((b) => b.title)).toEqual(["The game", "Test fixtures"]);
    const fixtures = blocks[1];
    expect(fixtures?.fixtures).toBe(true);
    expect(fixtures?.badge).toMatchObject({ earned: true, total: 1, finished: 1 });
    expect(fixtures?.parts).toEqual([
      { chapter: "part-a", letter: "A", counts: { s: 0, l: 0, c: 2 } },
    ]);
    // The real track did not count the fixture lesson.
    expect(blocks[0]?.badge.total).toBe(3);
  });

  it("makes no block for a track with no lesson in this build", () => {
    expect(buildTrackBlocks({ ...base, lessons: [], finished: new Set(), cards: [] })).toEqual([]);
  });
});

describe("TrackProgressRow", () => {
  const lessons = [lesson("l-a1", "part-a", ["q1", "q2"]), lesson("l-a2", "part-a", ["q1"])];
  const render = (
    finished: string[],
    cards: CardRow[],
    badges: Parameters<typeof buildTrackBlocks>[0]["badges"] = [],
  ) => {
    const [block] = buildTrackBlocks({
      ...base,
      lessons,
      finished: new Set(finished),
      cards,
      badges,
    });
    return renderToStaticMarkup(<TrackProgressRow block={block as NonNullable<typeof block>} />);
  };

  it("reads the exact counts and names the ring with the same words", () => {
    const html = render(["l-a1"], [card("l-a1", "q1", 30), card("l-a1", "q2", 2)]);
    expect(html).toContain("1 of 3 cards secure, 1 learning.");
    expect(html).toContain("Part A: 1 of 3 cards secure, 1 learning");
    expect(html).toContain("1 of 2 lessons finished.");
    expect(html).not.toContain("Track finished");
    expect(html).toContain('role="meter"');
  });

  it("says Not started. for a part with no cards", () => {
    const html = render([], []);
    expect(html).toContain("Not started.");
    expect(html).toMatch(/data-part-line="true"[^>]*>Not started.</);
    expect(html).not.toContain("secure, 0 learning.");
  });

  it("shows Track finished when earned and the new-lesson badge in singular and plural", () => {
    const stored = [
      {
        key: "badge:t01-the-game",
        value: { earnedAt: "2026-12-01T06:00:00.000Z", lessonIds: ["l-a1"] },
      },
    ];
    const one = render(["l-a1"], [], stored);
    expect(one).toContain("Track finished");
    expect(one).toContain("1 new lesson<");
    const none = render(["l-a1", "l-a2"], [], stored);
    expect(none).not.toContain("new lesson");
    const many = render(
      ["l-a1"],
      [],
      [
        {
          key: "badge:t01-the-game",
          value: { earnedAt: "2026-12-01T06:00:00.000Z", lessonIds: [] },
        },
      ],
    );
    expect(many).toContain("1 new lesson<");
  });

  it("uses the singular for one card", () => {
    expect(partLine({ s: 0, l: 0, c: 1 })).toBe("Not started.");
    expect(partLine({ s: 1, l: 0, c: 1 })).toBe("1 of 1 card secure, 0 learning.");
    expect(partMeterName({ chapter: "part-c", letter: "C", counts: { s: 0, l: 0, c: 2 } })).toBe(
      "Part C: 0 of 2 cards secure, 0 learning",
    );
  });

  it("never uses a streak, overdue or loss word", () => {
    const html = render(["l-a1"], [card("l-a1", "q1", 30)]);
    expect(html).not.toMatch(/streak|overdue|missed|behind|lost|backlog|points|score/i);
  });
});

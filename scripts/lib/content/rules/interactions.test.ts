// The interaction rules beyond the fixture folders: every quiz word limit of 05-UI-SPEC
// "Typography" (question 25, option 12, explanation 30 words; 2-4 options) and the order-sequence
// item limits (3-8 items, 10 words each), plus a clean pass for the real fixture lesson.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type {
  ArrangeShapeItem,
  ChoiceItem,
  LessonSpec,
  TapPitchItem,
} from "../../../../src/schemas/lesson.ts";
import { loadContext, loadLesson, loadSharedInputs } from "../context.ts";
import { formatIssue, type LessonInput, runRules } from "./index.ts";
import { interactionsRules, orderSequenceWordIssue, quizWordIssue } from "./interactions.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const words = (n: number) => Array.from({ length: n }, () => "word").join(" ");

const item = (over: Partial<ChoiceItem> = {}): ChoiceItem => ({
  id: "q-one",
  type: "choice",
  question: "Does the whole ball have to cross the line?",
  options: [
    { id: "yes", label: "Yes, all of it" },
    { id: "no", label: "No, most of it" },
  ],
  answer: "yes",
  explanation: "The whole ball must cross the goal line.",
  ...over,
});

describe("quiz word limits", () => {
  it("passes an item inside every limit, including the exact limits", () => {
    expect(quizWordIssue(item())).toBeNull();
    expect(
      quizWordIssue(
        item({
          question: words(25),
          options: [
            { id: "a", label: words(12) },
            { id: "b", label: "b" },
          ],
          explanation: words(30),
        }),
      ),
    ).toBeNull();
  });

  it("names the question, an option or the explanation over its limit", () => {
    expect(quizWordIssue(item({ question: words(26) }))).toBe(
      "the question of quiz item “q-one” has 26 words; the limit is 25",
    );
    expect(
      quizWordIssue(
        item({
          options: [
            { id: "yes", label: words(13) },
            { id: "no", label: "No" },
          ],
        }),
      ),
    ).toBe("option “yes” of quiz item “q-one” has 13 words; the limit is 12");
    expect(quizWordIssue(item({ explanation: words(31) }))).toBe(
      "the explanation of quiz item “q-one” has 31 words; the limit is 30",
    );
  });
});

describe("order-sequence item limits", () => {
  const items = (n: number, label = "An action") =>
    Array.from({ length: n }, (_, i) => ({ id: `i${i}`, label }));

  it("passes 3 to 8 items of at most 10 words", () => {
    expect(orderSequenceWordIssue({ items: items(3) })).toBeNull();
    expect(orderSequenceWordIssue({ items: items(6, words(10)) })).toBeNull();
    expect(orderSequenceWordIssue({ items: items(8) })).toBeNull();
  });

  it("names a list that is too short or too long, or an item over 10 words", () => {
    expect(orderSequenceWordIssue({ items: items(2) })).toBe(
      "items has 2 entries; an order task takes 3 to 8",
    );
    expect(orderSequenceWordIssue({ items: items(9) })).toBe(
      "items has 9 entries; an order task takes 3 to 8",
    );
    expect(orderSequenceWordIssue({ items: items(3, words(11)) })).toBe(
      "item “i0” has 11 words; the limit is 10",
    );
  });
});

describe("the real fixture lesson", () => {
  it("passes the interaction rules", () => {
    const lesson = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
    const ctx = { ...loadSharedInputs(ROOT), lessons: [lesson] };
    expect(runRules(ctx, interactionsRules).map(formatIssue)).toEqual([]);
    expect((lesson.spec as LessonSpec).steps.some((s) => s.interaction)).toBe(true);
  });
});

describe("loop-steps references (WR-C-08)", () => {
  const LOOP = "content/tracks/t00-start-here/part-a/the-lesson-loop";
  const real = loadContext(ROOT);
  const loop = real.lessons.find((l) => l.dir === LOOP);

  /** The real loop lesson with its loop-steps props edited, run through the interaction rules. */
  function lines(edit: (props: Record<string, unknown>) => void): string[] {
    const spec = structuredClone(loop?.spec) as LessonSpec;
    const step = spec.steps.find((s) => s.interaction?.id === "loop-steps");
    edit((step?.interaction?.props ?? {}) as Record<string, unknown>);
    const next = { ...loop, spec } as LessonInput;
    const ctx = { ...real, lessons: real.lessons.map((l) => (l.dir === LOOP ? next : l)) };
    return runRules(ctx, interactionsRules).map((i) => i.message);
  }

  const stagesOf = (p: Record<string, unknown>, i: number): { stepId: string } => {
    const entry = (p.stages as { stepId: string }[])[i];
    if (!entry) throw new Error(`no stage ${i}`);
    return entry;
  };

  it("passes the shipped lesson", () => {
    expect(lines(() => {})).toEqual([]);
  });

  it("refuses a source that is not a lesson, a step that is not in the source, and a stage that differs", () => {
    expect(
      lines((p) => {
        p.source = "no-such-lesson";
      })[0],
    ).toContain("source “no-such-lesson” is not a lesson of this build");
    expect(
      lines((p) => {
        stagesOf(p, 1).stepId = "no-such-step";
      })[0],
    ).toContain("names step “no-such-step”, which is not a step of");
    expect(
      lines((p) => {
        stagesOf(p, 1).stepId = stagesOf(p, 0).stepId;
      })[0],
    ).toContain("screen of");
  });

  it("refuses a scene the step does not list", () => {
    expect(
      lines((p) => {
        p.scene = "wyscout/v1-000000000000/scene-not-listed.json";
      })[0],
    ).toContain(
      "scene “wyscout/v1-000000000000/scene-not-listed.json” is not in the dataRefs of step",
    );
  });
});

const arrange: ArrangeShapeItem = {
  id: "q-line",
  type: "arrange-shape",
  question: "Drag the back four into a flat line.",
  players: [
    { id: "rb", label: "2", x: 62, y: 10 },
    { id: "cb", label: "5", x: 60, y: 26 },
    { id: "lb", label: "3", x: 64, y: 58 },
  ],
  targets: [
    { x: 35, y: 10 },
    { x: 35, y: 26 },
    { x: 35, y: 58 },
  ],
  explanation: "A flat line keeps every defender level.",
};

const tap: TapPitchItem = {
  id: "q-spot",
  type: "tap-pitch",
  question: "Tap the spot.",
  answer: { kind: "point", x: 94, y: 34 },
  explanation: "The cut-back lands there.",
};

/** The real fixture lesson with its first quiz item replaced, run through the interaction rules. */
function issuesWith(quiz: LessonSpec["quiz"]): string[] {
  const lesson = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
  const spec = lesson.spec as LessonSpec;
  const next = { ...lesson, spec: { ...spec, quiz } };
  const ctx = { ...loadSharedInputs(ROOT), lessons: [next] };
  return runRules(ctx, interactionsRules).map((i) => `${i.ruleId}: ${i.message}`);
}

/** The same fixture with its lock-in step replaced by an offside-line judge step. */
function issuesWithJudge(
  frames: readonly { itemId: string }[],
  quiz: LessonSpec["quiz"],
): string[] {
  const lesson = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
  const spec = lesson.spec as LessonSpec;
  const steps = spec.steps.map((step) =>
    step.id === "lock-in-quiz"
      ? { ...step, interaction: { id: "offside-line", props: { frames: [...frames] } } }
      : step,
  );
  const next = { ...lesson, spec: { ...spec, quiz, steps } };
  const ctx = { ...loadSharedInputs(ROOT), lessons: [next] };
  return runRules(ctx, interactionsRules).map((i) => `${i.ruleId}: ${i.message}`);
}

describe("quiz item types", () => {
  const spec = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true)
    .spec as LessonSpec;
  const choices = spec.quiz.filter((q) => q.type === "choice");

  it("quiz-ref names an item of the wrong type for quiz-choice", () => {
    const rest = choices.filter((q) => q.id !== "q-chain-length");
    const lines = issuesWith([{ ...arrange, id: "q-chain-length" }, ...rest]);
    expect(lines).toContain(
      "quiz-ref: Step “lock-in-quiz” asks quiz item “q-chain-length” of type “arrange-shape”, but quiz-choice needs a choice item. Fix the item type or the interaction.",
    );
  });

  it("word limits apply to pitch items", () => {
    expect(quizWordIssue({ ...tap, question: words(26) })).toBe(
      "the question of quiz item “q-spot” has 26 words; the limit is 25",
    );
    expect(quizWordIssue({ ...arrange, explanation: words(31) })).toBe(
      "the explanation of quiz item “q-line” has 31 words; the limit is 30",
    );
    expect(quizWordIssue(tap)).toBeNull();
  });

  it("quiz-item checks what JSON Schema cannot say about a pitch item", () => {
    const own = (item: ArrangeShapeItem | TapPitchItem) =>
      issuesWith([...choices, item]).filter((l) => l.startsWith("quiz-item:"));
    expect(own(arrange)).toEqual([]);
    expect(own({ ...arrange, targets: arrange.targets.slice(0, 2) })).toEqual([
      "quiz-item: Quiz item “q-line” has 3 players but 2 targets. Give every player one target.",
    ]);
    const onTheSpots = arrange.players.map((p, i) => ({
      ...p,
      x: arrange.targets[i]?.x ?? 0,
      y: arrange.targets[i]?.y ?? 0,
    }));
    expect(own({ ...arrange, players: onTheSpots })).toEqual([
      "quiz-item: Quiz item “q-line” starts with every player already on a spot. Move the start positions so the shape has to be made.",
    ]);
    // Not on the spots, but each start cell holds one: "Check shape" would be correct in the text version.
    const inTheCells = [
      { x: 40, y: 10 },
      { x: 38, y: 26 },
      { x: 40, y: 58 },
    ];
    expect(
      own({ ...arrange, players: arrange.players.map((p, i) => ({ ...p, ...inTheCells[i] })) }),
    ).toHaveLength(1);
    expect(own({ ...arrange, shapeLines: [["rb", "ghost"]] })).toEqual([
      "quiz-item: Quiz item “q-line” draws a shape line to “ghost”, who is not one of its players. Use player ids.",
    ]);
    expect(
      own({
        ...tap,
        phases: [
          { fromEvent: 4, name: "Late", nickname: "Late", text: "Later." },
          { fromEvent: 2, name: "Early", nickname: "Early", text: "Earlier." },
        ],
      }),
    ).toEqual([
      "quiz-item: Quiz item “q-spot” has scene phases that do not rise by fromEvent. Order them by the event each starts at.",
    ]);
  });

  it("quiz-ref accepts four choice items named by offside-line frames", () => {
    const ids = ["q-frame-1", "q-frame-2", "q-frame-3", "q-frame-4"];
    const lines = issuesWithJudge(
      ids.map((itemId) => ({ itemId })),
      [...choices, ...ids.map((id) => item({ id }))],
    );
    expect(lines.filter((line) => line.startsWith("quiz-ref:"))).toEqual([]);
  });

  it("quiz-ref reports a frame item missing from quiz[]", () => {
    const lines = issuesWithJudge(
      [{ itemId: "q-frame-1" }, { itemId: "q-frame-missing" }],
      [...choices, item({ id: "q-frame-1" })],
    );
    expect(lines).toContain(
      "quiz-ref: Step “lock-in-quiz” asks quiz item “q-frame-missing”, which is not in quiz[]. Add the item or fix the id.",
    );
  });

  it("quiz-ref reports a frame item that is not a choice item", () => {
    const lines = issuesWithJudge(
      [{ itemId: "q-frame-1" }],
      [...choices, { ...tap, id: "q-frame-1" }],
    );
    expect(lines).toContain(
      "quiz-ref: Step “lock-in-quiz” asks quiz item “q-frame-1” of type “tap-pitch”, but offside-line needs a choice item. Fix the item type or the interaction.",
    );
  });

  it("quiz-item treats frame items as asked, so their word limits are not duplicated there", () => {
    const ids = ["q-frame-1", "q-frame-2"];
    const lines = issuesWithJudge(
      ids.map((itemId) => ({ itemId })),
      [...choices, ...ids.map((id) => item({ id, question: words(26) }))],
    );
    expect(lines.filter((line) => line.startsWith("quiz-item:"))).toEqual([]);
  });
});

describe("tap-pitch answerability (WR-B01)", () => {
  const spec = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true)
    .spec as LessonSpec;
  const choices = spec.quiz.filter((q) => q.type === "choice");
  const own = (item: TapPitchItem) =>
    issuesWith([...choices, item]).filter((l) => l.startsWith("quiz-item:"));
  const square = (x: number, y: number, side: number): [number, number][] => [
    [x, y],
    [x + side, y],
    [x + side, y + side],
    [x, y + side],
  ];

  it("reports a zone answer too small to fill half of any grid cell", () => {
    const lines = own({ ...tap, answer: { kind: "zone", polygon: square(90, 30, 6) } });
    expect(lines).toEqual([
      "quiz-item: Quiz item “q-spot”: no grid cell or zone of the text version can be correct. Enlarge the zone or add a zone that holds the spot.",
    ]);
  });

  it("accepts a zone answer that fills a grid cell, and a point answer", () => {
    expect(own({ ...tap, answer: { kind: "zone", polygon: square(70, 0, 35) } })).toEqual([]);
    expect(own(tap)).toEqual([]);
  });

  it("reports named zones when none of them holds the spot", () => {
    const lines = own({
      ...tap,
      zones: [
        { id: "left", label: "Left", polygon: square(10, 10, 10) },
        { id: "right", label: "Right", polygon: square(10, 40, 10) },
      ],
    });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("no grid cell or zone of the text version can be correct");
    const ok = own({
      ...tap,
      zones: [
        { id: "left", label: "Left", polygon: square(10, 10, 10) },
        { id: "box", label: "Box", polygon: square(88, 28, 12) },
      ],
    });
    expect(ok).toEqual([]);
  });
});

describe("atEvent needs a scene event (WR-B02)", () => {
  const SCENE_REF = "wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json";
  const sceneFile = JSON.parse(readFileSync(join(ROOT, "public", "data", SCENE_REF), "utf8"));
  const count = (sceneFile as { events: unknown[] }).events.length;
  const lesson = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
  const spec = lesson.spec as LessonSpec;
  const choices = spec.quiz.filter((q) => q.type === "choice");

  function own(item: TapPitchItem): string[] {
    const ctx = {
      ...loadSharedInputs(ROOT),
      lessons: [{ ...lesson, spec: { ...spec, quiz: [...choices, item] } }],
      scenes: { [SCENE_REF]: sceneFile },
    };
    return runRules(ctx, interactionsRules)
      .filter((i) => i.ruleId === "quiz-item")
      .map((i) => i.message);
  }

  it("accepts the last event and reports the first one past it", () => {
    expect(own({ ...tap, scene: SCENE_REF, atEvent: count - 1 })).toEqual([]);
    expect(own({ ...tap, scene: SCENE_REF, atEvent: count })).toEqual([
      `Quiz item “q-spot” pauses at event ${count}, but the scene has ${count} events (0 to ${count - 1}). Use an event the scene has.`,
    ]);
  });

  it("reports atEvent with no scene", () => {
    expect(own({ ...tap, atEvent: 2 })).toEqual([
      "Quiz item “q-spot” has atEvent but no scene. Name the scene it pauses, or remove atEvent.",
    ]);
  });
});

describe("tap-pitch steps (06-08)", () => {
  /** The real fixture lesson with its lock-in-quiz step asking a tap-pitch item by `itemId`. */
  function tapIssues(itemId: string, quiz: LessonSpec["quiz"]): string[] {
    const lesson = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
    const spec = lesson.spec as LessonSpec;
    const steps = spec.steps.map((s) =>
      s.id === "lock-in-quiz" ? { ...s, interaction: { id: "tap-pitch", props: { itemId } } } : s,
    );
    const ctx = {
      ...loadSharedInputs(ROOT),
      lessons: [{ ...lesson, spec: { ...spec, steps, quiz } }],
    };
    return runRules(ctx, interactionsRules).map((i) => `${i.ruleId}: ${i.message}`);
  }
  const choices = (
    loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true).spec as LessonSpec
  ).quiz.filter((q) => q.type === "choice" && q.id !== "q-chain-length");

  it("quiz-ref accepts a tap-pitch item and reports no word issue twice", () => {
    expect(tapIssues("q-spot", [...choices, tap])).toEqual([]);
  });

  it("quiz-ref refuses a missing item and an item of another type", () => {
    expect(tapIssues("q-ghost", choices)).toContain(
      "quiz-ref: Step “lock-in-quiz” asks quiz item “q-ghost”, which is not in quiz[]. Add the item or fix the id.",
    );
    expect(tapIssues("q-line", [...choices, arrange])).toContain(
      "quiz-ref: Step “lock-in-quiz” asks quiz item “q-line” of type “arrange-shape”, but tap-pitch needs a tap-pitch item. Fix the item type or the interaction.",
    );
  });

  it("reports a prompt over 25 words once, from the props rule", () => {
    const long = { ...tap, question: words(26) };
    const lines = tapIssues("q-spot", [...choices, long]).filter((l) => l.includes("26 words"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("interaction-props");
  });
});

describe("scene phases and captions (06-11)", () => {
  const SCENE_REF = "wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json";
  const sceneFile = JSON.parse(readFileSync(join(ROOT, "public", "data", SCENE_REF), "utf8"));
  const phase = (fromEvent: number, name: string) => ({
    fromEvent,
    name,
    nickname: "Phase",
    text: "A phase of play.",
  });

  /** The real goal fixture with its see step given `phases`, and the scene file loaded. */
  function playbackIssues(phases: ReturnType<typeof phase>[]): string[] {
    const lesson = loadLesson(ROOT, "content/_fixtures/fx-a-goal-in-ten-actions", true);
    const spec = lesson.spec as LessonSpec;
    const steps = spec.steps.map((s) =>
      s.interaction?.id === "scene-playback"
        ? { ...s, interaction: { id: "scene-playback", props: { scene: SCENE_REF, phases } } }
        : s,
    );
    const ctx = {
      ...loadSharedInputs(ROOT),
      lessons: [{ ...lesson, spec: { ...spec, steps } }],
      scenes: { [SCENE_REF]: sceneFile },
    };
    return runRules(ctx, interactionsRules).map((i) => `${i.ruleId}: ${i.message}`);
  }

  it("accepts phases anchored on events the scene has", () => {
    expect(playbackIssues([phase(0, "Build-up"), phase(6, "Final third")])).toEqual([]);
  });

  it("reports a phase that starts at an event the scene does not have", () => {
    const lines = playbackIssues([phase(0, "Build-up"), phase(40, "Final third")]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("interaction-props");
    expect(lines[0]).toContain("phase “Final third” starts at event 40");
  });

  it("reports phases that do not rise by fromEvent", () => {
    const lines = playbackIssues([phase(4, "Late"), phase(2, "Early")]);
    expect(lines.join("\n")).toContain("do not rise by fromEvent");
  });

  it("reports a caption over 20 words, naming it", () => {
    // 15 one-letter words fit the 30-character name limit; with the 8-word event sentence: 23.
    const long = "a b c d e f g h i j k l m n o";
    const lines = playbackIssues([phase(0, long)]);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("the limit is 20");
  });
});

describe("pitch-explorer steps (08-09)", () => {
  /** The real fixture lesson with its explorer step carrying `prompt`. */
  function explorerIssues(prompt: string | undefined): string[] {
    const lesson = loadLesson(ROOT, "content/_fixtures/fx-pitch-tools", true);
    const spec = lesson.spec as LessonSpec;
    const steps = spec.steps.map((s) =>
      s.id === "touch-explore-markings"
        ? { ...s, interaction: { id: "pitch-explorer", props: prompt ? { prompt } : {} } }
        : s,
    );
    const ctx = { ...loadSharedInputs(ROOT), lessons: [{ ...lesson, spec: { ...spec, steps } }] };
    return runRules(ctx, interactionsRules).map((i) => `${i.ruleId}: ${i.message}`);
  }

  it("accepts no prompt and a prompt of 25 words", () => {
    expect(explorerIssues(undefined)).toEqual([]);
    expect(explorerIssues(words(25))).toEqual([]);
  });

  it("reports a prompt over 25 words once, from the props rule", () => {
    const lines = explorerIssues(words(26)).filter((l) => l.includes("26 words"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("interaction-props");
  });
});

describe("offside-line steps (08.1-10)", () => {
  function offsideIssues(prompt: string | undefined): string[] {
    const lesson = loadLesson(ROOT, "content/_fixtures/fx-pitch-tools", true);
    const spec = lesson.spec as LessonSpec;
    const steps = spec.steps.map((s) =>
      s.id === "touch-offside-line"
        ? {
            ...s,
            interaction: {
              id: "offside-line",
              props: { mode: "position", preset: "ahead", ...(prompt ? { prompt } : {}) },
            },
          }
        : s,
    );
    const ctx = { ...loadSharedInputs(ROOT), lessons: [{ ...lesson, spec: { ...spec, steps } }] };
    return runRules(ctx, interactionsRules).map((i) => `${i.ruleId}: ${i.message}`);
  }

  it("accepts no prompt and a prompt of 25 words", () => {
    expect(offsideIssues(undefined)).toEqual([]);
    expect(offsideIssues(words(25))).toEqual([]);
  });

  it("reports a prompt over 25 words once, from the props rule", () => {
    const lines = offsideIssues(words(26)).filter((l) => l.includes("26 words"));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("interaction-props");
  });
});

describe("arrange-shape zone items (08.1-15)", () => {
  const arrangeZones: ArrangeShapeItem = {
    id: "q-zones",
    type: "arrange-shape",
    question: "Drag each player into his zone.",
    players: [
      { id: "gk", label: "1", x: 55, y: 30, zone: "goalkeeper" },
      { id: "lcb", label: "2", x: 58, y: 12, zone: "centre-back" },
      { id: "rcb", label: "3", x: 62, y: 46, zone: "centre-back" },
    ],
    targets: [
      { x: 9, y: 34 },
      { x: 24, y: 26 },
      { x: 32, y: 34 },
    ],
    zones: [
      {
        id: "goalkeeper",
        label: "Goalkeeper",
        polygon: [
          [2, 24],
          [16, 24],
          [16, 44],
          [2, 44],
        ],
      },
      {
        id: "centre-back",
        label: "Centre-back",
        polygon: [
          [18, 14],
          [38, 14],
          [38, 46],
          [18, 46],
        ],
      },
    ],
    explanation: "The goalkeeper guards the goal, the centre-backs cover the middle.",
  };

  const zoneIssues = (over: Partial<ArrangeShapeItem> = {}): string[] =>
    issuesWith([{ ...arrangeZones, ...over }]).filter((line) => line.includes("q-zones"));

  it("accepts a well-formed zone item", () => {
    expect(zoneIssues()).toEqual([]);
  });

  it("reports the player who names no zone while the others do", () => {
    const players = arrangeZones.players.map((p) => {
      if (p.id !== "lcb") return { ...p };
      const { zone: _zone, ...rest } = p;
      return rest;
    });
    expect(zoneIssues({ players }).join("\n")).toContain("lcb");
  });

  it("reports a zone id that is not in the zones list", () => {
    const players = arrangeZones.players.map((p) =>
      p.id === "gk" ? { ...p, zone: "sweeper" } : p,
    );
    const out = zoneIssues({ players }).join("\n");
    expect(out).toContain("sweeper");
    expect(out).toContain("gk");
  });

  it("reports two zones sharing one label", () => {
    const zones = arrangeZones.zones?.map((z) =>
      z.id === "centre-back" ? { ...z, label: "Goalkeeper" } : z,
    );
    expect(zoneIssues({ zones }).join("\n")).toContain("Goalkeeper");
  });

  it("reports a target that stands outside the polygon of its player's zone", () => {
    const targets = arrangeZones.targets.map((t) => ({ ...t }));
    targets[0] = { x: 30, y: 30 };
    const out = zoneIssues({ targets }).join("\n");
    expect(out).toContain("gk");
  });

  it("reports a zone item that starts already solved", () => {
    const players = arrangeZones.players.map((p) => {
      const zone = arrangeZones.zones?.find((z) => z.id === p.zone);
      const xs = zone?.polygon.map(([x]) => x) ?? [0];
      const ys = zone?.polygon.map(([, y]) => y) ?? [0];
      return {
        ...p,
        x: xs.reduce((a, b) => a + b, 0) / xs.length,
        y: ys.reduce((a, b) => a + b, 0) / ys.length,
      };
    });
    expect(zoneIssues({ players }).join("\n")).toContain("starts with every player already");
  });

  it("reports zone marks on players with no zones list on the item", () => {
    expect(zoneIssues({ zones: undefined }).join("\n")).toContain("zones");
  });

  it("reports nothing new for an item with no zone marks at all", () => {
    const players = arrangeZones.players.map(({ zone: _zone, ...p }) => p);
    expect(zoneIssues({ zones: undefined, players })).toEqual([]);
  });
});

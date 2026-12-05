// The offside-line rule beyond the fixture folders (08.1-13): variant count/order/repetition,
// event presence and time order, and the model's own offside-position judgement at ball-played,
// exercised against the real authored scenes so content and rule cannot drift apart.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadContext } from "../context.ts";
import { judgeStepProblems, offenceStepProblems } from "./offside-line.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..", "..");
const ctx = loadContext(ROOT);

const ORDER = ["stays-out", "plays-ball", "blocks-view", "rebound", "deliberate-play", "restart"];
const SCENES: Record<string, string> = {
  "stays-out": "authored:offside-offence-stays-out",
  "plays-ball": "authored:offside-offence-plays-ball",
  "blocks-view": "authored:offside-offence-blocks-view",
  rebound: "authored:offside-offence-rebound",
  "deliberate-play": "authored:offside-offence-deliberate-play",
  restart: "authored:offside-offence-throw-in",
};

interface TestVariant {
  involvement: string;
  scene: string;
  ballPlayed: string;
  decisive: string;
}

function validProps(): { attacker: string; variants: TestVariant[] } {
  return {
    attacker: "attacking-9",
    variants: ORDER.map((involvement) => ({
      involvement,
      scene: SCENES[involvement] ?? "",
      ballPlayed: "ball-played",
      decisive: "decisive",
    })),
  };
}

function variantAt(props: { variants: TestVariant[] }, i: number): TestVariant {
  const v = props.variants[i];
  if (!v) throw new Error("test setup: the variant list is too short");
  return v;
}

function withVariant(
  props: { attacker: string; variants: TestVariant[] },
  i: number,
  patch: Partial<TestVariant>,
) {
  return {
    ...props,
    variants: props.variants.map((v, at) => (at === i ? { ...v, ...patch } : v)),
  };
}

describe("offside-line offence variants", () => {
  it("passes the six real variants in the model order", () => {
    expect(offenceStepProblems(validProps(), ctx)).toEqual([]);
  });

  it("fails a step with five variants, a repeated involvement, or the wrong order", () => {
    const five = validProps();
    five.variants.pop();
    expect(offenceStepProblems(five, ctx).join(" ")).toContain("six choices");

    const repeated = validProps();
    repeated.variants = repeated.variants.map((v, i) =>
      i === repeated.variants.length - 1 ? { ...variantAt(repeated, 0) } : v,
    );
    expect(offenceStepProblems(repeated, ctx).join(" ")).toContain("repeats an involvement");

    const swapped = validProps();
    swapped.variants = [variantAt(swapped, 1), variantAt(swapped, 0), ...swapped.variants.slice(2)];
    expect(offenceStepProblems(swapped, ctx).join(" ")).toContain("orders its variants");
  });

  it("fails missing event ids and a decisive event that does not come after ball-played", () => {
    const missing = withVariant(validProps(), 1, { decisive: "no-such-event" });
    expect(offenceStepProblems(missing, ctx).join(" ")).toContain("does not have");

    const backwards = withVariant(validProps(), 1, {
      ballPlayed: "decisive",
      decisive: "ball-played",
    });
    expect(offenceStepProblems(backwards, ctx).join(" ")).toContain("before the ball is played");
  });

  it("fails an attacker who is onside when the ball is played, in the Law's words", () => {
    const onside = validProps();
    onside.attacker = "attacking-10";
    const message = offenceStepProblems(onside, ctx).join(" ");
    expect(message).toContain("is not in an offside position when the ball is played");
  });
});

describe("offside-line judge frames", () => {
  const judgeProps = {
    attacker: "attacking-9",
    frames: [
      {
        itemId: "q-judge-level",
        scene: "authored:offside-judge-level",
        t: 2,
        // biome-ignore lint/suspicious/noThenProperty: a frame narration field of the Law content, never a Promise
        then: "he receives the pass.",
        description: "The attacker is level with the second-last defender as the pass leaves.",
        involvement: "plays-ball",
      },
      {
        itemId: "q-judge-stays-out",
        scene: "authored:offside-judge-stays-out",
        t: 2,
        // biome-ignore lint/suspicious/noThenProperty: a frame narration field of the Law content, never a Promise
        then: "he stays out of the shot.",
        description: "The attacker is beyond the second-last defender as the pass leaves.",
        involvement: "stays-out",
      },
      {
        itemId: "q-judge-blocks-view",
        scene: "authored:offside-judge-blocks-view",
        t: 2,
        // biome-ignore lint/suspicious/noThenProperty: a frame narration field of the Law content, never a Promise
        then: "he blocks the goalkeeper’s view.",
        description: "The attacker stands in the goalkeeper’s line of vision.",
        involvement: "blocks-view",
      },
      {
        itemId: "q-judge-save-rebound",
        scene: "authored:offside-judge-save-rebound",
        t: 2,
        // biome-ignore lint/suspicious/noThenProperty: a frame narration field of the Law content, never a Promise
        then: "he plays the rebound.",
        description: "The goalkeeper saves the shot and the rebound reaches the attacker.",
        involvement: "deliberate-save",
      },
    ],
  };
  const quiz = [
    { id: "q-judge-level", answer: "onside" },
    { id: "q-judge-stays-out", answer: "offside-position-only" },
    { id: "q-judge-blocks-view", answer: "offside-offence" },
    { id: "q-judge-save-rebound", answer: "offside-offence" },
  ].map((item) => ({
    ...item,
    type: "choice",
    question: "What does the Law say?",
    options: [
      { id: "onside", label: "Onside" },
      { id: "offside-position-only", label: "Offside position only" },
      { id: "offside-offence", label: "Offside offence" },
    ],
    explanation: "The Law says so.",
  }));

  it("passes the four Law-checked real frame scenes", () => {
    expect(judgeStepProblems(judgeProps, quiz, ctx)).toEqual([]);
  });

  it("fails a choice item answer that disagrees with the model", () => {
    const wrong = quiz.map((q) =>
      q.id === "q-judge-level" ? { ...q, answer: "offside-offence" } : q,
    );
    expect(judgeStepProblems(judgeProps, wrong, ctx).join(" ")).toContain(
      "disagrees with the model",
    );
  });

  it("fails verdict words in a frame description", () => {
    const bad = {
      ...judgeProps,
      frames: judgeProps.frames.map((f, i) =>
        i === 0 ? { ...f, description: "This is offside." } : f,
      ),
    };
    expect(judgeStepProblems(bad, quiz, ctx).join(" ")).toContain("verdict word");
  });

  it("fails a frozen time outside the scene frame times", () => {
    const bad = {
      ...judgeProps,
      frames: judgeProps.frames.map((f, i) => (i === 0 ? { ...f, t: 99 } : f)),
    };
    expect(judgeStepProblems(bad, quiz, ctx).join(" ")).toContain(
      "outside the scene’s frame times",
    );
  });
});

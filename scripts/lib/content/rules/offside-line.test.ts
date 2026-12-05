// The offside-line rule beyond the fixture folders (08.1-13): variant count/order/repetition,
// event presence and time order, and the model's own offside-position judgement at ball-played,
// exercised against the real authored scenes so content and rule cannot drift apart.
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loadContext } from "../context.ts";
import { offenceStepProblems } from "./offside-line.ts";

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

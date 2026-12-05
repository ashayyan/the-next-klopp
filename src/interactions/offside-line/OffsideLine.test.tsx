// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { type OffsideLineProps, offsideLineProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import {
  checkJudgeFrame,
  initialJudgeState,
  nextJudgeFrame,
  selectJudgeOption,
} from "./JudgeMode.tsx";
import OffsideLine from "./OffsideLine.tsx";
import OffsideLineText from "./OffsideLineText.tsx";

function render(
  Component: (props: InteractionComponentProps<OffsideLineProps>) => React.ReactNode,
  raw: unknown,
): string {
  return renderToStaticMarkup(
    <Component
      props={offsideLineProps.parse(raw)}
      stepId="s"
      quiz={[]}
      steps={[]}
      onDone={() => {}}
      headingId="h"
      visit={new Map()}
    />,
  );
}

describe("offside-line props", () => {
  it("parses position mode with its default preset", () => {
    const parsed = offsideLineProps.parse({ mode: "position" });
    expect(parsed.preset).toBe("ahead");
    expect(offsideLineProps.safeParse({ mode: "position", preset: "ahead" }).success).toBe(true);
  });

  it("rejects unknown keys, unknown presets and malformed scene references", () => {
    expect(offsideLineProps.safeParse({ mode: "position", extra: true }).success).toBe(false);
    expect(offsideLineProps.safeParse({ mode: "position", preset: "bad-preset" }).success).toBe(
      false,
    );
    expect(
      offsideLineProps.safeParse({
        mode: "offence",
        variants: [{ involvement: "plays-ball", scene: "not-authored" }],
      }).success,
    ).toBe(false);
  });
});

describe("offside-line position mode", () => {
  it("shows the model verdict, the Law source and exactly one orange mark", () => {
    const html = render(OffsideLine, {
      mode: "position",
      preset: "ahead",
      prompt: "Drag the attacker and read the verdict.",
    });
    expect(html).toContain('data-verdict="offside-position"');
    expect(html).toContain("Being here is not an offence on its own.");
    expect(html).toContain("Law 11, IFAB Laws of the Game 2026/27. Positions snap to 10 cm.");
    const stage = html.slice(0, html.indexOf("data-legend"));
    expect(stage.match(/fill="var\(--accent\)"/g)).toHaveLength(1);
  });

  it("starts the restart preset on open play and shows the restart choice", () => {
    const html = render(OffsideLine, { mode: "position", preset: "restart" });
    expect(html).toContain('data-verdict="offside-position"');
    expect(html).toContain('aria-label="Restart"');
    expect(html).toContain("Open play");
    expect(html).toContain("Throw-in");
  });

  it("makes the defender and ball draggable in the free preset", () => {
    const html = render(OffsideLine, { mode: "position", preset: "free" });
    expect(html).toContain('data-offside-draggable="attacker"');
    expect(html).toContain('data-offside-draggable="defender"');
    expect(html).toContain('data-offside-draggable="ball"');
    expect(html).toContain("Second-last defender: metres from the goal line");
    expect(html).toContain("Ball: metres from the goal line");
  });
});

describe("offside-line text version", () => {
  it("keeps the stepper, restart control and read-out without the pitch stage", () => {
    const html = render(OffsideLineText, { mode: "position", preset: "restart" });
    expect(html).toContain('data-offside-line-text=""');
    expect(html).not.toContain("data-pitch");
    expect(html).toContain("Metres ahead of the offside line");
    expect(html).toContain('aria-label="Restart"');
    expect(html).toContain('data-verdict="offside-position"');
  });
});
describe("offside-line offence mode", () => {
  const offenceProps = {
    mode: "offence",
    attacker: "attacking-9",
    variants: [
      {
        involvement: "plays-ball",
        scene: "authored:offside-offence-plays-ball",
        ballPlayed: "ball-played",
        decisive: "decisive",
      },
    ],
  };

  it("parses offence mode with attacker and per-variant event ids", () => {
    const parsed = offsideLineProps.parse(offenceProps);
    expect(parsed.attacker).toBe("attacking-9");
    expect(parsed.variants?.[0]?.ballPlayed).toBe("ball-played");
    expect(parsed.variants?.[0]?.decisive).toBe("decisive");
  });

  it("rejects variants missing the ballPlayed or decisive event ids", () => {
    expect(
      offsideLineProps.safeParse({
        mode: "offence",
        attacker: "attacking-9",
        variants: [{ involvement: "plays-ball", scene: "authored:offside-offence-plays-ball" }],
      }).success,
    ).toBe(false);
  });

  it("asks what the attacker does next with the six UI-SPEC choices in order", () => {
    const html = render(OffsideLine, {
      ...offenceProps,
      variants: [
        "stays-out",
        "plays-ball",
        "blocks-view",
        "rebound",
        "deliberate-play",
        "restart",
      ].map((involvement) => ({
        involvement,
        scene: "authored:offside-offence-plays-ball",
        ballPlayed: "ball-played",
        decisive: "decisive",
      })),
    });
    expect(html).toContain("What does the attacker do next?");
    expect(html).toContain("Stays out of it");
    expect(html).toContain("Plays the ball");
    expect(html).toContain("Plays a rebound off the post");
    expect(html).toContain("Receives it straight from a throw-in");
    // The sixth UI-SPEC option renders exactly once: the labels are the model's OFFENCE_CHOICES,
    // imported, so the count proves the radio list is complete rather than a copied subset.
    expect(html.match(/Receives it straight from a throw-in/g) ?? []).toHaveLength(1);
    const order = [
      "Stays out of it",
      "Plays the ball",
      "Blocks the goalkeeper",
      "Plays a rebound",
      "deliberate pass",
      "throw-in",
    ].map((s) => html.indexOf(s));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});

describe("offside-line judge mode", () => {
  const frames = [
    {
      itemId: "q-judge-level",
      scene: "authored:offside-judge-level",
      t: 2,
      // biome-ignore lint/suspicious/noThenProperty: a frame narration field of the Law content, never a Promise
      then: "he receives the pass.",
      description: "The attacker is level with the second-last defender as the pass leaves.",
      involvement: "plays-ball",
    },
  ];

  it("requires every frame to carry its involvement", () => {
    const frame = { ...frames[0] } as Record<string, unknown>;
    delete frame.involvement;
    expect(
      offsideLineProps.safeParse({ mode: "judge", frames: [frame, frame, frame, frame] }).success,
    ).toBe(false);
    expect(offsideLineProps.safeParse({ mode: "judge", frames }).success).toBe(false);
  });

  it("opens on frame one with the three Law answers and no verdict copy", () => {
    const four = [0, 1, 2, 3].map((i) => ({ ...frames[0], itemId: `q-judge-${i}` }));
    const html = render(OffsideLine, { mode: "judge", frames: four });
    expect(html).toContain("Frame 1 of 4");
    expect(html).toContain("Then: he receives the pass.");
    expect(html).toContain("Onside");
    expect(html).toContain("Offside position only");
    expect(html).toContain("Offside offence");
    expect(html).toContain("Check answer");
    expect(html).not.toContain("not built yet");
  });

  it("checks once, advances frames, and finishes after frame four", () => {
    let state = initialJudgeState(4);
    state = selectJudgeOption(state, "onside");
    const checked = checkJudgeFrame(state, "onside");
    expect(checked.done).toBe(true);
    expect(checked.state.answers[0]).toMatchObject({
      selected: "onside",
      checked: true,
      correct: true,
    });
    expect(checkJudgeFrame(checked.state, "onside").done).toBe(false);
    state = nextJudgeFrame(checked.state);
    expect(state.frame).toBe(1);
    state = nextJudgeFrame({ ...state, frame: 3 });
    expect(state.complete).toBe(true);
  });

  it("shows the frame description in the text version", () => {
    const four = [0, 1, 2, 3].map((i) => ({ ...frames[0], itemId: `q-judge-${i}` }));
    const html = render(OffsideLineText, { mode: "judge", frames: four });
    expect(html).toContain('data-mode="judge"');
    expect(html).toContain('data-offside-line-text=""');
    expect(html).toContain("The attacker is level with the second-last defender");
    expect(html).toContain("Offside position only");
    expect(html).not.toContain("not built yet");
  });

  it("renders the feedback and four ink-only summary marks after frame four", () => {
    const four = [0, 1, 2, 3].map((i) => ({ ...frames[0], itemId: `q-judge-${i}` }));
    const visit = new Map<string, unknown>();
    visit.set("offside-line:judge:s", {
      frame: 3,
      complete: true,
      answers: [
        { selected: "onside", checked: true, correct: true, caseLine: "Level: onside." },
        {
          selected: "onside",
          checked: true,
          correct: false,
          caseLine: "Offside position, but he stays out of it.",
        },
        {
          selected: "offside-offence",
          checked: true,
          correct: true,
          caseLine: "Offside offence: interfering with an opponent.",
        },
        {
          selected: "offside-offence",
          checked: true,
          correct: true,
          caseLine: "Offside offence: gaining an advantage.",
        },
      ],
    });
    const html = renderToStaticMarkup(
      <OffsideLine
        props={offsideLineProps.parse({ mode: "judge", frames: four })}
        stepId="s"
        quiz={[]}
        steps={[]}
        onDone={() => {}}
        headingId="h"
        visit={visit}
      />,
    );
    expect(html).toContain("Matches the Law.");
    expect(html).toContain("3 of 4 match the Law.");
    expect(html.match(/data-judge-mark="matched"/g)).toHaveLength(3);
    expect(html.match(/data-judge-mark="unmatched"/g)).toHaveLength(1);
    const summary = html.slice(html.indexOf("data-judge-summary"));
    expect(summary).not.toContain("%");
  });
});

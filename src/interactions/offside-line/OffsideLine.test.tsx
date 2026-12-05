// @vitest-environment node
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { type OffsideLineProps, offsideLineProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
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

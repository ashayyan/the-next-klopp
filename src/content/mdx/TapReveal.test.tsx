// @vitest-environment node
// The reveal of a predict step (06-UI review fix 1): the true pass, the answer, and either the
// learner's tap with the gap line or a plain sentence saying no tap is recorded.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import scenePublished from "../../../public/data/wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json";
import { parseScene } from "../../scene/validate.ts";
import type { TapPitchItem } from "../../schemas/lesson.ts";
import { NO_TAP_LINE, revealGlyphs, revealLine, TapRevealStill } from "./TapReveal.tsx";

const parsed = parseScene(scenePublished);
if (!parsed.ok) throw new Error("the published goal scene must parse");
const scene = parsed.scene;

const item: TapPitchItem = {
  id: "q-tap-next-pass",
  type: "tap-pitch",
  question: "Where does De Bruyne's pass arrive?",
  answer: { kind: "point", x: 82.61, y: 19.95, tolerance: 5 },
  scene: "wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json",
  atEvent: 6,
  explanation: "He played it forward to Sané.",
} as TapPitchItem;

describe("revealLine", () => {
  it("says the gap in words when a tap is stored", () => {
    expect(revealLine(item, { x: 80, y: 20 })).toBe("Within 5 m of the spot.");
    expect(revealLine(item, { x: 60, y: 20 })).toMatch(/^About \d+ m /);
  });

  it("says nothing is recorded when there is no tap, and never frames it as a miss", () => {
    expect(revealLine(item, null)).toBe(NO_TAP_LINE);
    expect(NO_TAP_LINE).not.toMatch(/missed|behind|overdue|haven['’]t|streak/i);
  });
});

describe("revealGlyphs", () => {
  it("lists your answer and the gap only when there is a tap to show", () => {
    expect(revealGlyphs(null, true)).toEqual(["answer-key"]);
    expect(revealGlyphs({ x: 1, y: 1 }, true)).toEqual(["answer-yours", "answer-key"]);
    expect(revealGlyphs({ x: 1, y: 1 }, false)).toEqual(["answer-yours", "answer-key", "gap"]);
  });
});

describe("TapRevealStill outside a lesson frame", () => {
  it("draws the real pass with no item, and never a gap line", () => {
    const html = renderToStaticMarkup(<TapRevealStill scene={scene} itemId="q-tap-next-pass" />);
    expect(html).toContain('data-tap-reveal="no-tap"');
    expect(html).toContain('data-layer="events"');
    expect(html).not.toContain('data-glyph="gap"');
    expect(html).not.toContain('data-glyph="answer-yours"');
  });
});

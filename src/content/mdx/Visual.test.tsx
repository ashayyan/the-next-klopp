// @vitest-environment node
// `<Visual crop law attacker compare caption compareCaption>` (08.1-11): the Chapter 3 figure
// options. The still behaviour is tested at the SceneStill level with the parsed fixture scene;
// the compare layout at the Visual level, where the scenes load asynchronously and the loading
// block still proves the grid and the captions.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { lineX, toDm } from "../../interactions/offside-line/model.ts";
import authoredFixture from "../../scene/fixtures/authored.json";
import { parseScene } from "../../scene/validate.ts";
import { offsideOverlay, SceneStill } from "./SceneStill.tsx";
import { parseCrop, Visual } from "./Visual.tsx";

const parsed = parseScene(authoredFixture);
if (!parsed.ok) throw new Error("the authored fixture scene must parse");
const scene = parsed.scene;

const still = (props: Partial<Parameters<typeof SceneStill>[0]>) =>
  renderToStaticMarkup(<SceneStill scene={scene} at="end" {...props} />);

describe("parseCrop", () => {
  it("parses a metres range and rejects malformed or out-of-range strings", () => {
    expect(parseCrop("80-105")).toEqual({ from: 80, to: 105 });
    expect(parseCrop("x")).toBeUndefined();
    expect(parseCrop("105-80")).toBeUndefined();
    expect(parseCrop("80-106")).toBeUndefined();
    expect(parseCrop("-5-80")).toBeUndefined();
    expect(parseCrop(undefined)).toBeUndefined();
  });
});

describe("offsideOverlay", () => {
  it("computes the line from lineX in the interaction model, never its own arithmetic", () => {
    const overlay = offsideOverlay(scene, 4, "home-3");
    expect(overlay).not.toBeNull();
    const opponentsDm = [380, 360];
    expect(overlay?.lineDm).toBe(lineX({ ballDm: toDm(37.4), opponentsDm }));
    expect(overlay?.attacker).toMatchObject({ id: "home-3", x: 26, y: 14 });
  });

  it("returns null for an unknown attacker instead of drawing a wrong line", () => {
    expect(offsideOverlay(scene, 4, "nobody")).toBeNull();
  });
});

describe("SceneStill crop and law overlay", () => {
  it("crop narrows the pitch viewBox to the given stretch", () => {
    const viewBoxOf = (markup: string) => /viewBox="([^"]+)"/.exec(markup)?.[1];
    const full = viewBoxOf(still({}));
    const cropped = viewBoxOf(still({ crop: { from: 80, to: 105 } }));
    expect(cropped).toBeDefined();
    expect(cropped).not.toBe(full);
  });

  it("law=offside draws the line at the frame's lineX and the leading-part mark, chalk ring on the attacker", () => {
    const markup = still({ law: "offside", attacker: "home-3" });
    expect(markup).toContain('data-glyph="offside-line"');
    expect(markup).toContain('data-glyph="leading-part"');
    expect(markup).toContain('data-glyph="highlight"');
    // Exactly one orange on the pitch stage: the ball. Nothing else may use the accent fill.
    const stage = markup.slice(0, markup.indexOf("data-legend"));
    expect(stage.split('fill="var(--accent)"').length - 1).toBeLessThanOrEqual(1);
  });

  it("the legend lists the offside line and the leading part", () => {
    const markup = still({ law: "offside", attacker: "home-3" });
    const legend = markup.slice(markup.indexOf("data-legend"));
    expect(legend).toContain("Offside line");
    expect(legend).toContain("Front of the body");
  });

  it("draws no overlay without an attacker", () => {
    const markup = still({ law: "offside" });
    expect(markup).not.toContain('data-glyph="offside-line"');
  });
});

describe("Visual compare", () => {
  it("renders the pair in one grid with a caption under each still", () => {
    const markup = renderToStaticMarkup(
      <Visual
        scene="authored:authored-back-four-shift"
        compare="authored:corner-kick-positions"
        caption="Direct free kick"
        compareCaption="Indirect free kick"
      />,
    );
    expect(markup).toContain("data-visual-compare");
    expect(markup).toContain("md:grid-cols-2");
    expect(markup).toContain("Direct free kick");
    expect(markup).toContain("Indirect free kick");
    expect((markup.match(/data-compare-still/g) ?? []).length).toBe(2);
  });
});

// @vitest-environment node
// The Notation legend starts collapsed under 768 px and expanded from it (06-UI review fix 2), unless
// the caller says otherwise. A collapsed legend still names every swatch.
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import board from "../../scene/fixtures/board.json";
import { parseScene } from "../../scene/validate.ts";
import { LEGEND_COLLAPSE_BELOW_PX, Legend } from "./Legend.tsx";

const parsed = parseScene(board);
if (!parsed.ok) throw new Error("the board fixture must parse");
const scene = parsed.scene;

/** A window whose width is `px`: matchMedia answers min-width queries from it. */
function atWidth(px: number) {
  const matchMedia = (query: string) => ({
    matches: Number(/min-width:\s*(\d+)px/.exec(query)?.[1] ?? Number.POSITIVE_INFINITY) <= px,
    media: query,
  });
  vi.stubGlobal("window", { matchMedia });
}

afterEach(() => vi.unstubAllGlobals());

describe("Legend default state", () => {
  it("is collapsed at 375 px and keeps every label", () => {
    atWidth(375);
    const html = renderToStaticMarkup(<Legend scene={scene} density={false} />);
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("Expand notation");
    expect(html).toContain('data-legend-entry="ball"');
    expect(html).toContain("Ball");
    expect(html).not.toContain(
      "Small orange circle with a dark ring: the only orange on the pitch.",
    );
  });

  it("is expanded at 768 px and wider, with the break at exactly 768", () => {
    expect(LEGEND_COLLAPSE_BELOW_PX).toBe(768);
    for (const px of [768, 1440]) {
      atWidth(px);
      const html = renderToStaticMarkup(<Legend scene={scene} density={false} />);
      expect(html).toContain('aria-expanded="true"');
    }
    atWidth(767);
    expect(renderToStaticMarkup(<Legend scene={scene} density={false} />)).toContain(
      'aria-expanded="false"',
    );
  });

  it("obeys an explicit initialExpanded at any width", () => {
    atWidth(375);
    expect(
      renderToStaticMarkup(<Legend scene={scene} density={false} initialExpanded />),
    ).toContain('aria-expanded="true"');
    atWidth(1440);
    expect(
      renderToStaticMarkup(<Legend scene={scene} density={false} initialExpanded={false} />),
    ).toContain('aria-expanded="false"');
  });
});

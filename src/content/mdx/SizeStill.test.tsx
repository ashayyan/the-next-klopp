// @vitest-environment node
// `<SizeStill show>` (07-04): the pitch-size board in display mode, drawn from closed presets.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SIZE_STILL_SHOWS } from "../../interactions/pitch-size/model.ts";
import { SizeStill } from "./SizeStill.tsx";

const html = (show: string) => renderToStaticMarkup(<SizeStill show={show} />);
/** The pitch part of the markup: everything before the legend, whose swatches repeat the glyphs. */
const pitchOf = (markup: string) => markup.slice(0, markup.indexOf("<section"));
const count = (markup: string, needle: string) => markup.split(needle).length - 1;

describe("SizeStill", () => {
  it("draws a board for every preset, marked as a still with no handle or steppers", () => {
    for (const show of SIZE_STILL_SHOWS) {
      const markup = html(show);
      expect(markup, show).toContain("data-visual");
      expect(markup, show).toContain(`data-size-still="${show}"`);
      expect(markup, show).toContain("data-scene-still");
      expect(markup, show).not.toContain('data-glyph="corner-handle"');
      expect(markup, show).not.toContain("data-pitch-corner");
      expect(markup, show).not.toContain("data-interaction-readout");
      expect(markup, show).not.toContain("Touchline length");
    }
  });

  it("law1: two size-bound outlines with the smallest and largest chips, no zone", () => {
    const markup = html("law1");
    expect(count(pitchOf(markup), 'data-glyph="size-bound"')).toBe(2);
    expect(markup).toContain("Smallest: 90 m by 45 m");
    expect(markup).toContain("Largest: 120 m by 90 m");
    expect(pitchOf(markup)).not.toContain('data-glyph="zone"');
    expect(markup).toContain('data-legend-entry="size-bound"');
  });

  it("international: two outlines with their chips", () => {
    const markup = html("international");
    expect(count(pitchOf(markup), 'data-glyph="size-bound"')).toBe(2);
    expect(markup).toContain("International: smallest");
    expect(markup).toContain("International: largest");
  });

  it("ranges: both zones with their chips and no answer mark, no 105 by 68 field", () => {
    const markup = html("ranges");
    expect(count(pitchOf(markup), 'data-glyph="zone"')).toBe(2);
    expect(markup).toContain("Law 1: the corner can sit here");
    expect(markup).toContain("International matches");
    expect(pitchOf(markup)).not.toContain('data-glyph="answer-key"');
    expect(markup).toContain("Pitch, 90 by 45 metres");
  });

  it("ranges: one legend entry per zone, each with its own dash, and no generic Zone entry", () => {
    const markup = html("ranges");
    expect(markup).toContain('data-legend-entry="zone-law1"');
    expect(markup).toContain('data-legend-entry="zone-international"');
    expect(markup).not.toContain('data-legend-entry="zone"');
    expect(pitchOf(markup)).toContain('data-zone="law1"');
    expect(pitchOf(markup)).toContain('data-zone="international"');
    expect(pitchOf(markup)).toContain('stroke-dasharray="4 3"');
    expect(pitchOf(markup)).toContain('stroke-dasharray="8 3 2 3"');
  });

  it("answer: the two zones and one answer-key diamond, drawn in, no corner handle", () => {
    const markup = html("answer");
    expect(count(pitchOf(markup), 'data-glyph="zone"')).toBe(2);
    expect(count(pitchOf(markup), 'data-glyph="answer-key"')).toBe(1);
    expect(markup).toContain('data-part="diamond"');
    expect(markup).toContain("draw-in_var(--duration-draw)");
    expect(markup).toContain("Pitch, 105 by 68 metres");
    expect(markup).toContain('data-legend-entry="answer-key"');
    expect(markup).not.toContain("corner-handle");
    expect(markup).not.toContain("Pitch corner (drag it)");
  });

  it("standard: the plain 105 by 68 pitch with no outline and no zone", () => {
    const markup = html("standard");
    expect(markup).toContain("Pitch, 105 by 68 metres");
    expect(pitchOf(markup)).not.toContain('data-glyph="size-bound"');
    expect(pitchOf(markup)).not.toContain('data-glyph="zone"');
  });

  it("an unknown show value draws nothing (T-07-08)", () => {
    expect(html("nonsense")).toBe("");
    expect(html("")).toBe("");
  });
});

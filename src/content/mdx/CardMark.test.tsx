// @vitest-environment node
// `<CardMark kind>` (08.1-11, UI-SPEC "Cards without hue", STYLE.md §4): cards in the line system,
// named in words, never a yellow or red hue and never the accent.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CardMark } from "./CardMark.tsx";
import { CARD_MARK_KINDS } from "./cardMarkKinds.ts";

const html = (kind: string) => renderToStaticMarkup(<CardMark kind={kind} />);

describe("CardMark", () => {
  it("caution: a hatched 3:4 outline, named in words, with the accessible name of the words", () => {
    const markup = html("caution");
    expect(markup).toContain('data-card-mark="caution"');
    expect(markup).toContain('patternTransform="rotate(45)"');
    expect(markup).toContain('stroke="var(--ink-muted)"');
    expect(markup).toContain("Caution (yellow card)");
    expect(markup).toContain('role="img"');
    expect(markup).toContain('aria-label="Caution (yellow card)"');
  });

  it("sending-off: a solid --ink rectangle, named in words", () => {
    const markup = html("sending-off");
    expect(markup).toContain('data-card-mark="sending-off"');
    expect(markup).toContain('fill="var(--ink)"');
    expect(markup).toContain("Sending-off (red card)");
    expect(markup).toContain('aria-label="Sending-off (red card)"');
  });

  it("both: the two marks in one figure, row from 768 px and stacked below", () => {
    const markup = html("both");
    expect(markup).toContain('data-card-mark="both"');
    expect(markup).toContain("min-[768px]:flex-row");
    expect(markup).toContain("Caution (yellow card)");
    expect(markup).toContain("Sending-off (red card)");
  });

  it("no mark uses a yellow or red hue or the accent, in any kind", () => {
    for (const kind of CARD_MARK_KINDS) {
      const markup = html(kind);
      expect(markup, kind).not.toContain("--accent");
      expect(markup, kind).not.toMatch(/#ff|#f[0-9a-f]{2}0|yellow"|red"|fill="yellow|fill="red/i);
    }
  });

  it("draws nothing for an unknown kind (threat T-08.1-19)", () => {
    expect(html("nonsense")).toBe("");
  });
});

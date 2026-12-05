// @vitest-environment node
// `<Fact trial>` (08.1-11, UI-SPEC E2): a trial claim carries the neutral Badge "Trial, not the
// Law" before the words and keeps its source chip; without the attribute nothing changes.
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { type ClaimScope, ClaimScopeContext } from "./claimContext.ts";
import { Fact } from "./Fact.tsx";

const SCOPE: ClaimScope = {
  citations: ["src-ifab"],
  source: (id) =>
    id === "src-ifab"
      ? {
          id: "src-ifab",
          title: "Laws of the Game 2026/27",
          publisher: "The IFAB",
          type: "regulation",
          licence: null,
          url: "https://example.org/laws",
          as_of: "2026-11-27",
          effective_date: "2026-07-01",
        }
      : undefined,
  dataset: () => undefined,
  buildDate: "2026-11-28",
  dev: true,
};

const render = (node: ReactNode) =>
  renderToStaticMarkup(
    <ClaimScopeContext.Provider value={SCOPE}>{node}</ClaimScopeContext.Provider>,
  );

describe("Fact trial badge", () => {
  it("renders the neutral trial badge before the text and keeps the source chip", () => {
    const markup = render(
      <Fact source="src-ifab" trial>
        A player level with the second-last opponent is not in an offside position.
      </Fact>,
    );
    expect(markup).toContain("Trial, not the Law");
    expect(markup.indexOf("Trial, not the Law")).toBeLessThan(markup.indexOf("A player level"));
    expect(markup).toContain("data-source-chip");
    expect(markup).toContain('data-badge="neutral"');
  });

  it("without trial renders exactly as before: no badge, same words and chip", () => {
    const markup = render(
      <Fact source="src-ifab">A player level with the second-last opponent is onside.</Fact>,
    );
    expect(markup).not.toContain("Trial, not the Law");
    expect(markup).toContain("A player level with the second-last opponent is onside.");
    expect(markup).toContain("data-source-chip");
  });
});

// @vitest-environment node
// `<ConnectRow>` (07-07): "Coming next" until a shipped lesson lists the concept, then a link.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { ConnectRowView, connectTarget } from "./ConnectRow.tsx";

const view = (to: string | null, title: string) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <ConnectRowView to={to} title={title} />
    </MemoryRouter>,
  );

const POOL: Parameters<typeof connectTarget>[1] = [
  { id: "draft-one", status: "draft", concepts: ["pitch-markings"] },
  { id: "shipped-one", status: "shipped", concepts: ["pitch-markings", "pitch-dimensions"] },
  { id: "shipped-two", status: "shipped", concepts: ["pitch-markings"] },
];

describe("connectTarget", () => {
  it("links to the first shipped lesson that lists the concept", () => {
    expect(connectTarget("pitch-markings", POOL)).toBe("/learn/shipped-one");
  });

  it("ignores a lesson that is not shipped", () => {
    expect(connectTarget("pitch-markings", POOL.slice(0, 1))).toBeNull();
  });

  it("is null for a concept no lesson lists", () => {
    expect(connectTarget("pitch-areas", POOL)).toBeNull();
    expect(connectTarget("", POOL)).toBeNull();
  });
});

describe("ConnectRowView", () => {
  it("shows the title and the badge Coming next, with no link, when nothing is shipped", () => {
    const markup = view(null, "Pitch markings");
    expect(markup).toContain("Pitch markings");
    expect(markup).toContain("Coming next");
    expect(markup).toContain('data-badge="neutral"');
    expect(markup).toContain('data-list-row="plain"');
    expect(markup).not.toContain("<a ");
  });

  it("keeps the badge out of the word count as claim chrome", () => {
    expect(view(null, "Boxes and areas")).toContain("<span data-claim-meta");
  });

  it("is a link with no badge when a shipped lesson teaches the concept", () => {
    const markup = view("/learn/shipped-one", "Pitch markings");
    expect(markup).toContain('href="/learn/shipped-one"');
    expect(markup).toContain('data-list-row="link"');
    expect(markup).not.toContain("Coming next");
  });
});

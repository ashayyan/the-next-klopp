// @vitest-environment node
// `<ConnectRow>` (07-07): "Coming next" until a shipped lesson lists the concept, then a link.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { ConnectRowView, connectTarget, routeTarget } from "./ConnectRow.tsx";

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

describe("routeTarget (the to form, T-08-48)", () => {
  it("keeps an app route that starts with one slash", () => {
    expect(routeTarget("/watch-gym")).toBe("/watch-gym");
    expect(routeTarget("/learn/pitch-dimensions?step=a")).toBe("/learn/pitch-dimensions?step=a");
  });

  it("refuses a scheme, a protocol-relative path, a bare word and control characters", () => {
    for (const bad of [
      "https://example.com/",
      "javascript:alert(1)",
      "//example.com/",
      "/\\example.com",
      "watch-gym",
      "/a\nb",
      "",
    ]) {
      expect(routeTarget(bad)).toBeNull();
    }
    expect(routeTarget(undefined)).toBeNull();
  });

  it("renders a link row for a route and a plain row, not Coming next, when the route is refused", () => {
    const link = view(routeTarget("/watch-gym"), "Open the Watch Gym");
    expect(link).toContain('href="/watch-gym"');
    expect(link).toContain("Open the Watch Gym");
    const refused = renderToStaticMarkup(
      <MemoryRouter>
        <ConnectRowView to={routeTarget("javascript:alert(1)")} title="Open the Watch Gym" plain />
      </MemoryRouter>,
    );
    expect(refused).not.toContain("<a ");
    expect(refused).not.toContain("Coming next");
    expect(refused).toContain('data-list-row="plain"');
  });
});

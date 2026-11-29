// @vitest-environment node
// StatusPanel (05-UI-SPEC "Loading and errors", "Not-found and app error"): the danger border is a
// 4 px left border drawn only for tone="danger"; at most one primary action.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { StatusPanel } from "./StatusPanel.tsx";

const render = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("StatusPanel", () => {
  it("draws the danger border only for tone=danger", () => {
    const plain = render(<StatusPanel heading="Heading" body="Body" />);
    const danger = render(<StatusPanel tone="danger" heading="Heading" body="Body" />);
    expect(plain).toContain('data-tone="plain"');
    expect(plain).not.toContain("border-danger");
    expect(danger).toContain('data-tone="danger"');
    expect(danger).toContain("border-danger");
    expect(danger).toContain("border-l-4");
  });

  it("renders the heading at the requested level, h2 by default", () => {
    expect(render(<StatusPanel heading="Same" body="b" />)).toMatch(/<h2[^>]*>Same<\/h2>/);
    expect(render(<StatusPanel heading="Top" headingLevel={1} body="b" />)).toMatch(
      /<h1[^>]*tabindex="-1"[^>]*>Top<\/h1>/,
    );
  });

  it("renders one primary button and standalone links", () => {
    const html = render(
      <StatusPanel
        heading="Coming next"
        body="Body text."
        primary={{ label: "Reload page", onClick: () => {} }}
        links={[{ label: "What’s new", to: "/whats-new" }]}
      />,
    );
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Reload page</);
    expect(html).toMatch(/href="\/whats-new"[^>]*>What’s new</);
  });

  it("turns a `to` primary into a button that navigates in-app", () => {
    const html = render(
      <StatusPanel heading="h" body="b" primary={{ label: "Browse the tracks", to: "/tracks" }} />,
    );
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Browse the tracks</);
  });

  it("renders text, not markup, in the heading and the body", () => {
    const html = render(<StatusPanel heading={"<b>x</b>"} body={"<i>y</i>"} />);
    expect(html).not.toContain("<b>");
    expect(html).not.toContain("<i>");
    expect(html).toContain("&lt;b&gt;x&lt;/b&gt;");
  });
});

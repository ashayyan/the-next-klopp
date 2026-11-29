// @vitest-environment node
// LessonLink (CR-02): the link rule is re-checked at render. A refused URL renders as text with no
// href; an in-app path goes through the router; an https link gets no opener or referrer.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { LessonLink, lessonComponents } from "./components.tsx";

const inRouter = (href: string) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <LessonLink href={href}>next</LessonLink>
    </MemoryRouter>,
  );

describe("LessonLink", () => {
  it("is the MDX a component", () => {
    expect(lessonComponents.a).toBe(LessonLink);
  });

  it("renders a refused URL as plain text", () => {
    for (const href of ["/\t/evil.example", "javascript:alert(1)", "//evil.example"]) {
      const html = inRouter(href);
      expect(html, href).toBe("<span>next</span>");
    }
    expect(renderToStaticMarkup(<LessonLink>next</LessonLink>)).toBe("<span>next</span>");
  });

  it("routes an in-app path, also outside a router", () => {
    expect(inRouter("/learn/x")).toContain('href="/learn/x"');
    expect(renderToStaticMarkup(<LessonLink href="/learn/x">next</LessonLink>)).toContain(
      'href="/learn/x"',
    );
  });

  it("gives an https link no opener or referrer", () => {
    const html = inRouter("https://www.theifab.com/laws");
    expect(html).toContain('href="https://www.theifab.com/laws"');
    expect(html).toContain('rel="noopener noreferrer"');
  });
});

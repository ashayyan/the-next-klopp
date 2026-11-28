// @vitest-environment node
// Static checks of the lesson frame parts; the browser behaviour (focus, announcements, history
// replace) is walked in tests/walker/walker.spec.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Breadcrumb } from "../../ui/shell/Breadcrumb.tsx";
import { pageTitle } from "../../ui/shell/usePageTitle.ts";
import { LessonComplete } from "./LessonComplete.tsx";

const text = (html: string) => html.replace(/<[^>]+>/g, "");
const count = (html: string, needle: string) => html.split(needle).length - 1;

function render(node: React.ReactNode): string {
  return renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);
}

describe("LessonComplete", () => {
  it("shows the finished line and Browse the tracks when nothing comes next", () => {
    const html = render(
      <LessonComplete
        title="A goal in ten actions"
        next={null}
        trackTitle="The game"
        letter="A"
        chapterHref="/tracks/t01-the-game/part-a"
      />,
    );
    expect(html).toContain("data-lesson-complete");
    expect(html).toMatch(/<h2[^>]*tabindex="-1"[^>]*>Lesson finished<\/h2>/i);
    expect(text(html)).toContain("You finished “A goal in ten actions”.");
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Browse the tracks</);
    expect(html).not.toContain("Back to The game");
  });

  it("offers the next lesson and the way back to its part when one exists", () => {
    const html = render(
      <LessonComplete
        title="A goal in ten actions"
        next={{ id: "t01-what-is-a-goal", title: "What is a goal" }}
        trackTitle="The game"
        letter="A"
        chapterHref="/tracks/t01-the-game/part-a"
      />,
    );
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Start: What is a goal</);
    expect(html).toMatch(/href="\/tracks\/t01-the-game\/part-a"[^>]*>Back to The game, part A</);
    expect(text(html)).not.toMatch(/score|great job/i);
  });
});

describe("Breadcrumb", () => {
  it("is an ordered list in a named nav with hidden separators and the last item current", () => {
    const html = render(
      <Breadcrumb
        items={[
          { label: "Tracks", href: "/tracks" },
          { label: "The game", href: "/tracks/t01-the-game" },
          { label: "Part A" },
        ]}
      />,
    );
    expect(html).toMatch(/<nav[^>]*aria-label="Breadcrumb"[^>]*><ol/);
    expect(count(html, "<li")).toBe(3);
    expect(html.match(/<span aria-hidden="true"[^>]*>\/<\/span>/g)).toHaveLength(2);
    expect(html).toContain('href="/tracks"');
    expect(html).toContain('href="/tracks/t01-the-game"');
    expect(html).toMatch(/<span aria-current="page"[^>]*>Part A<\/span>/);
    expect(count(html, "<a")).toBe(2);
  });
});

describe("pageTitle", () => {
  it("joins the page title and the app name with an en dash", () => {
    expect(pageTitle("A goal in ten actions")).toBe("A goal in ten actions – The Next Klopp");
    expect(pageTitle(null)).toBe("The Next Klopp");
  });
});

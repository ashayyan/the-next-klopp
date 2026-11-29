// @vitest-environment node
// Static checks of the lesson frame parts; the browser behaviour (focus, announcements, history
// replace) is walked in tests/walker/walker.spec.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { Breadcrumb } from "../../ui/shell/Breadcrumb.tsx";
import { pageTitle } from "../../ui/shell/usePageTitle.ts";
import { Visual } from "../mdx/Visual.tsx";
import { LessonComplete } from "./LessonComplete.tsx";
import {
  LAYOUT,
  layoutFor,
  QUESTION_INTERACTIONS,
  screenClasses,
  screenKind,
  titleSizeClass,
} from "./layout.ts";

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

describe("layout", () => {
  it("gives the data-lab template the 2 / 6 / 4 spans at 1440", () => {
    const c = screenClasses("data-lab", "visual");
    expect(c.rail).toContain("xl:col-span-2");
    expect(c.centre).toContain("xl:col-start-3 xl:col-span-6");
    expect(c.step).toContain("xl:col-start-9 xl:col-span-4");
    expect(LAYOUT["data-lab"].centre).toContain("xl:col-span-6");
  });

  it("gives concept 2 / 7 / 3, and simulation and regulation 2 / 6 / 4", () => {
    expect(LAYOUT.concept.centre).toContain("xl:col-span-7");
    expect(LAYOUT.concept.reading).toContain("xl:col-span-3");
    for (const t of ["simulation", "regulation"] as const) {
      expect(LAYOUT[t].centre).toContain("xl:col-span-6");
      expect(LAYOUT[t].reading).toContain("xl:col-span-4");
    }
  });

  it("lays an unbuilt template out in the concept frame", () => {
    expect(layoutFor("case-study")).toBe(LAYOUT.concept);
    expect(layoutFor("capstone")).toBe(LAYOUT.concept);
  });

  it("puts a text-only screen's step in the centre columns at most 65ch wide", () => {
    const c = screenClasses("data-lab", "text-only");
    expect(c.step).toContain("xl:col-start-3 xl:col-span-6");
    expect(c.step).toContain("max-w-prose");
    expect(c.centre).toBe("hidden");
    expect(c.reading).toBe("contents");
    expect(c.tail).toContain("xl:col-start-9");
  });

  it("keeps DOM order as the visual order below 1280 px: no CSS order on any region", () => {
    for (const kind of ["visual", "question", "text-only"] as const) {
      const c = screenClasses("concept", kind);
      for (const [region, classes] of Object.entries(c)) {
        expect(classes, `${kind} ${region}`).not.toMatch(/(^|s)(w+:)?order-/);
      }
    }
  });

  it("places the step, the visual and the tail by grid row at 1440", () => {
    const c = screenClasses("concept", "visual");
    expect(c.step).toContain("xl:row-start-2");
    expect(c.centre).toContain("xl:row-start-2 xl:row-span-2");
    expect(c.tail).toContain("xl:row-start-3");
    // The nav follows the legend and source line in the reading column, not the visual's foot.
    expect(c.nav).not.toContain("xl:mt-auto");
    expect(screenClasses("concept", "question").nav).not.toContain("xl:mt-auto");
    expect(screenClasses("concept", "text-only").nav).toContain("xl:mt-auto");
  });

  it("classifies screens by visual and interaction", () => {
    expect(screenKind(false, undefined)).toBe("text-only");
    expect(screenKind(true, undefined)).toBe("visual");
    expect(screenKind(true, "scene-playback")).toBe("visual");
    expect(screenKind(false, "drag-player")).toBe("visual");
    for (const id of QUESTION_INTERACTIONS) expect(screenKind(true, id)).toBe("question");
  });
});

describe("Visual", () => {
  it("renders in place outside a lesson frame, marked data-visual", () => {
    const html = renderToStaticMarkup(
      <Visual>
        <svg aria-hidden="true" />
      </Visual>,
    );
    expect(html).toMatch(/^<div data-visual[^>]*><svg/);
  });
});

describe("lesson title size", () => {
  it("is Display on the first screen and Heading below 768 px after it", () => {
    expect(titleSizeClass(0)).toBe("text-display");
    expect(titleSizeClass(1)).toBe("text-heading md:text-display");
    expect(titleSizeClass(7)).toContain("md:text-display");
  });
});

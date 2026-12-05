// @vitest-environment node
// Static checks of the lesson frame parts; the browser behaviour (focus, announcements, history
// replace) is walked in tests/walker/walker.spec.ts.

import { renderToStaticMarkup } from "react-dom/server";
import { prerenderToNodeStream } from "react-dom/static";
import { createMemoryRouter, MemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import LessonPage from "../../routes/learn/LessonPage.tsx";
import { Breadcrumb } from "../../ui/shell/Breadcrumb.tsx";
import { pageTitle } from "../../ui/shell/usePageTitle.ts";
import { findLesson, loadLesson } from "../lessons.ts";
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
import { finishIndex } from "./stages.ts";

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
    expect(layoutFor("review")).toBe(LAYOUT.concept);
    expect(layoutFor("capstone")).toBe(LAYOUT.concept);
  });

  it("lays case-study out in its own frame: centre columns 3-8, reading 9-12, and a pin", () => {
    expect(layoutFor("case-study")).toBe(LAYOUT["case-study"]);
    expect(LAYOUT["case-study"].centre).toContain("xl:col-start-3 xl:col-span-6");
    expect(LAYOUT["case-study"].reading).toContain("xl:col-start-9 xl:col-span-4");
    expect(screenClasses("case-study", "visual").pin).toContain("sticky");
    expect(screenClasses("case-study", "visual").pin).toContain("max-h-[45dvh]");
    expect(screenClasses("case-study", "visual").pin).toContain("md:max-h-[50dvh]");
    expect(screenClasses("concept", "visual").pin).toBe("");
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

describe("focus mode: the first render", () => {
  const LESSON_ID = "fx-a-goal-in-ten-actions";

  async function renderFocus(focus: boolean): Promise<string> {
    const router = createMemoryRouter(
      [
        {
          path: "/learn/:lessonId",
          loader: async () => ({ lesson: await loadLesson(LESSON_ID), saved: null, focus }),
          Component: LessonPage,
        },
      ],
      { initialEntries: [`/learn/${LESSON_ID}`] },
    );
    const end = Date.now() + 10_000;
    while (!router.state.initialized) {
      if (Date.now() > end) throw new Error("router did not settle");
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    const { prelude } = await prerenderToNodeStream(<RouterProvider router={router} />);
    let html = "";
    for await (const chunk of prelude) html += chunk.toString();
    return html;
  }

  it("paints the stored mode on the first render: no step rail, no lesson time, switch checked", async () => {
    const on = await renderFocus(true);
    expect(on).toContain('data-focus="on"');
    expect(on).not.toContain("data-lesson-time");
    expect(on).toMatch(/role="switch"[^>]*aria-checked="true"/);
    // The rail cell stays in the grid (so the pitch does not move) but holds nothing.
    expect(on).toMatch(/data-region="rail"[^>]*><\/div>/);
  });

  it("paints the full lesson when the mode is off", async () => {
    const off = await renderFocus(false);
    expect(off).toContain('data-focus="off"');
    expect(off).toContain("data-lesson-time");
    expect(off).toMatch(/role="switch"[^>]*aria-checked="false"/);
    expect(off).not.toMatch(/data-region="rail"[^>]*><\/div>/);
  });
});

describe("resume: the saved screen", () => {
  const LESSON_ID = "fx-a-goal-in-ten-actions";
  const lesson = findLesson(LESSON_ID);
  const third = lesson?.steps[2]?.id ?? "";

  async function renderSaved(
    url: string,
    savedStepId: string,
    extra: { stage?: string; finishedAt?: string } = {},
  ): Promise<string> {
    const router = createMemoryRouter(
      [
        {
          path: "/learn/:lessonId",
          loader: async () => ({
            lesson: await loadLesson(LESSON_ID),
            saved: { stepId: savedStepId, doneStepIds: ["gone-step"], ...extra },
          }),
          Component: LessonPage,
        },
      ],
      { initialEntries: [url] },
    );
    const end = Date.now() + 10_000;
    while (!router.state.initialized) {
      if (Date.now() > end) throw new Error("router did not settle");
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    const { prelude } = await prerenderToNodeStream(<RouterProvider router={router} />);
    let html = "";
    for await (const chunk of prelude) html += chunk.toString();
    return html;
  }

  it("opens the saved screen when the URL has no ?step=", async () => {
    expect(third).not.toBe("");
    const html = await renderSaved(`/learn/${LESSON_ID}`, third);
    expect(html).toContain(`data-step-id="${third}"`);
    expect(html).toContain(`id="step-heading-${third}"`);
    expect(html).toContain("Screen 3 of");
  });

  it("lets an explicit ?step= win over the saved screen", async () => {
    const first = lesson?.steps[0]?.id ?? "";
    const html = await renderSaved(`/learn/${LESSON_ID}?step=${first}`, third);
    expect(html).toContain(`data-step-id="${first}"`);
    expect(html).not.toContain(`data-step-id="${third}"`);
  });

  it("opens screen 1 when the saved screen is not in the lesson", async () => {
    const html = await renderSaved(`/learn/${LESSON_ID}`, "a-screen-this-lesson-lost");
    expect(html).toContain("Screen 1 of");
  });

  it("shows the resume note and the start link on a reopened lesson, text only", async () => {
    const html = await renderSaved(`/learn/${LESSON_ID}`, third, { stage: "touch" });
    expect(html).toContain('data-resume-note="resumed"');
    expect(text(html)).toContain("Picked up where you left off.");
    expect(html).toMatch(/<a[^>]*data-variant="standalone"[^>]*>Start from the beginning<\/a>/);
    expect(html).toContain(`href="?step=${lesson?.steps[0]?.id}"`);
  });

  it("shows no note with an explicit ?step=, with nothing saved on screen 1, or when finished", async () => {
    const first = lesson?.steps[0]?.id ?? "";
    const explicit = await renderSaved(`/learn/${LESSON_ID}?step=${first}`, third);
    expect(explicit).not.toContain("data-resume-note");
    const atStart = await renderSaved(`/learn/${LESSON_ID}`, first, { stage: "hook" });
    expect(atStart).not.toContain("data-resume-note");
    const done = await renderSaved(`/learn/${LESSON_ID}`, third, {
      stage: "touch",
      finishedAt: "2026-11-29T10:00:00.000Z",
    });
    expect(done).not.toContain("data-resume-note");
    expect(done).toContain("Screen 1 of");
  });

  it("opens the first screen of the same stage with the changed-stage note", async () => {
    const html = await renderSaved(`/learn/${LESSON_ID}`, "a-screen-this-lesson-lost", {
      stage: "touch",
    });
    expect(text(html)).toContain(
      "This lesson changed since your last visit, so it opens at the start of Touch it.",
    );
    expect(html).not.toContain("Start from the beginning");
    expect(html).toContain(`data-step-id="${lesson?.steps[2]?.id}"`);
  });

  it("opens screen 1 with the changed note when the saved stage is unknown too", async () => {
    const html = await renderSaved(`/learn/${LESSON_ID}`, "a-screen-this-lesson-lost");
    expect(text(html)).toContain(
      "This lesson changed since your last visit, so it opens at the start.",
    );
    expect(html).toContain("Screen 1 of");
  });
});

describe("skip to the quick check (D-22)", () => {
  const LESSON_ID = "fx-a-goal-in-ten-actions";
  const lesson = findLesson(LESSON_ID);
  const firstLockIn = lesson?.steps.find((s) => s.stage === "lock-in")?.id ?? "";
  const lastLockIn = [...(lesson?.steps ?? [])].reverse().find((s) => s.stage === "lock-in")?.id;

  async function renderOffer(
    url: string,
    data: { saved?: object | null; quickCheck?: string | null },
  ): Promise<string> {
    const router = createMemoryRouter(
      [
        {
          path: "/learn/:lessonId",
          loader: async () => ({
            lesson: await loadLesson(LESSON_ID),
            saved: data.saved ?? null,
            quickCheck: data.quickCheck ?? null,
          }),
          Component: LessonPage,
        },
      ],
      { initialEntries: [url] },
    );
    const end = Date.now() + 10_000;
    while (!router.state.initialized) {
      if (Date.now() > end) throw new Error("router did not settle");
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
    const { prelude } = await prerenderToNodeStream(<RouterProvider router={router} />);
    let html = "";
    for await (const chunk of prelude) html += chunk.toString();
    return html;
  }

  it("shows the sentence and the standalone link on screen 1 of an offered lesson", async () => {
    const html = await renderOffer(`/learn/${LESSON_ID}`, { quickCheck: firstLockIn });
    expect(html).toContain('data-quick-check-note="offer"');
    expect(text(html)).toContain("Your starting-point map says you know this.");
    expect(html).toMatch(/<a[^>]*data-variant="standalone"[^>]*>Skip to the quick check<\/a>/);
    expect(html).toContain(`href="/learn/${LESSON_ID}?step=${firstLockIn}&amp;skip=quick"`);
    expect(html).toContain("max-[479px]:basis-full");
  });

  it("shows nothing without an offer, and a resume note wins the slot", async () => {
    const none = await renderOffer(`/learn/${LESSON_ID}`, {});
    expect(none).not.toContain("data-quick-check-note");
    const third = lesson?.steps[2]?.id ?? "";
    const resumed = await renderOffer(`/learn/${LESSON_ID}`, {
      quickCheck: firstLockIn,
      saved: { stepId: third, doneStepIds: [], stage: "touch" },
    });
    expect(resumed).toContain('data-resume-note="resumed"');
    expect(resumed).not.toContain("data-quick-check-note");
  });

  it("with skip=quick shows the status line, and the last lock-in screen finishes the lesson", async () => {
    const html = await renderOffer(`/learn/${LESSON_ID}?step=${lastLockIn}&skip=quick`, {});
    expect(html).toContain('data-quick-check-note="active"');
    expect(text(html)).toContain("Quick check: answer these to finish the lesson.");
    expect(html).not.toContain("Skip to the quick check");
    // The button waits for the answer, so the finish point is checked on the pure selector.
    const steps = lesson?.steps ?? [];
    expect(finishIndex(steps, true)).toBe(steps.findIndex((s) => s.id === lastLockIn));
    expect(finishIndex(steps, false)).toBe(steps.length - 1);
  });

  it("changes nothing for any other word (exact word only)", async () => {
    const html = await renderOffer(`/learn/${LESSON_ID}?step=${lastLockIn}&skip=yes`, {});
    expect(html).not.toContain("data-quick-check-note");
  });
});

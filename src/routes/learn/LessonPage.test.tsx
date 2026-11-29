// @vitest-environment node
// Renders /learn/:lessonId through a memory data router with React's static prerender, which waits
// for the lazy route and the lazy lesson MDX (Suspense) before it returns the HTML.
// The repo has no DOM test environment, so the frame is checked through its HTML and the router
// navigation the CTA performs (`?step=` with replace); focus and announcements are walker checks.
import { prerenderToNodeStream } from "react-dom/static";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { findLesson } from "../../content/lessons.ts";
import { resolveSaved } from "../../content/runtime/resume.ts";
import { buildRoutes } from "../../routes.ts";
import { lessonBreadcrumb, lessonPlace } from "./LessonPage.tsx";

const LESSON_ID = "fx-a-goal-in-ten-actions";

type MemoryRouter = ReturnType<typeof createMemoryRouter>;

async function settled(router: MemoryRouter): Promise<void> {
  const end = Date.now() + 10_000;
  while (!router.state.initialized || router.state.navigation.state !== "idle") {
    if (Date.now() > end) throw new Error("router did not settle");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

async function render(router: MemoryRouter): Promise<string> {
  await settled(router);
  const { prelude } = await prerenderToNodeStream(<RouterProvider router={router} />);
  let html = "";
  for await (const chunk of prelude) html += chunk.toString();
  return html;
}

const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("LessonPage", () => {
  const lesson = findLesson(LESSON_ID);

  it("finds the fixture lesson in the test build", () => {
    expect(lesson?.fixture).toBe(true);
    expect(lesson?.dir).toBe(`/content/_fixtures/${LESSON_ID}`);
  });

  it("renders the title as h1 and exactly one step screen", async () => {
    const router = createMemoryRouter(buildRoutes({ includeDev: false }), {
      initialEntries: [`/learn/${LESSON_ID}`],
    });
    const html = await render(router);
    expect(html).toMatch(/<h1[^>]*>A goal in ten actions<\/h1>/);
    // The prerender may leave the Suspense fallback (data-lesson-step="loading") next to the swapped-in
    // screen once the shell is large (Fizz outlines the boundary past 12.8 KB), so count real screens.
    expect(count(html, 'data-lesson-step="true"')).toBe(1);
    expect(html).toContain(`data-step-id="${lesson?.steps[0]?.id}"`);
    expect(html).toContain(">Continue to See it<");
  });

  it("renders the frame regions: rail, title, context, step, visual, source and nav", async () => {
    const router = createMemoryRouter(buildRoutes({ includeDev: false }), {
      initialEntries: [`/learn/${LESSON_ID}?step=predict-the-shooter`],
    });
    const html = await render(router);
    expect(html).toContain("data-step-rail");
    expect(html).toMatch(/data-step="predict" data-status="current" aria-current="step"/);
    expect(html).toContain("The game, part A");
    expect(html).toContain('data-region="visual"');
    expect(html).toContain('data-region="source"');
    expect(html).toContain('aria-label="Lesson screens"');
    expect(html).toContain("Screen 4 of 9");
    // The predict screen holds predict-then-reveal (05-11): its "Lock in my guess" is the one
    // primary until the guess is locked; only then does the CTA "See the answer" appear.
    expect(html).toContain('data-interaction="predict-then-reveal"');
    expect(html).toContain(">Lock in my guess<");
    expect(html).not.toContain(">See the answer<");
    expect(html).toContain(">Back<");
  });

  it("has no Back on the first screen and puts the step heading in the step region", async () => {
    const router = createMemoryRouter(buildRoutes({ includeDev: false }), {
      initialEntries: [`/learn/${LESSON_ID}`],
    });
    const html = await render(router);
    expect(html).toContain("Screen 1 of 9");
    expect(html).not.toContain(">Back<");
    expect(html).toMatch(
      /<section[^>]*data-lesson-step[^>]*>\s*<h2[^>]*id="step-heading-hook-ten-actions"[^>]*tabindex="-1"/i,
    );
  });

  it("lays the data-lab fixture out on the 12-column grid with a text-only step in the centre", async () => {
    const router = createMemoryRouter(buildRoutes({ includeDev: false }), {
      initialEntries: [`/learn/${LESSON_ID}?step=connect-shapes`],
    });
    const html = await render(router);
    expect(html).toContain('data-template="data-lab"');
    expect(html).toContain("xl:grid xl:grid-cols-12");
    expect(html).toContain('data-screen-kind="text-only"');
    expect(html).toMatch(
      /<section data-lesson-step="true" data-step-id="connect-shapes" class="[^"]*xl:col-start-3 xl:col-span-6/,
    );
  });

  it("keeps the rail at Predict on the reveal screen and at Lock it in on lock-in-recall", async () => {
    for (const [stepId, rail] of [
      ["reveal-the-shooter", "predict"],
      ["lock-in-recall", "lock-it-in"],
    ] as const) {
      const router = createMemoryRouter(buildRoutes({ includeDev: false }), {
        initialEntries: [`/learn/${LESSON_ID}?step=${stepId}`],
      });
      const html = await render(router);
      expect(html).toMatch(new RegExp(`data-step="${rail}" data-status="current"`));
    }
  });

  it("Continue targets the second step and moving there renders it alone", async () => {
    const first = lesson?.steps[0]?.id ?? "";
    const second = lesson?.steps[1]?.id ?? "";
    const router = createMemoryRouter(buildRoutes({ includeDev: false }), {
      initialEntries: [`/learn/${LESSON_ID}`],
    });
    await render(router);

    // The same navigation the button's handler performs.
    await router.navigate(`/learn/${LESSON_ID}?step=${second}`, { replace: true });
    const after = await render(router);
    // A lazy interaction on the step leaves its Suspense fallback (data-lesson-step="loading") in the
    // prerendered output next to the swapped-in content, so count the real step sections only.
    expect(count(after, 'data-lesson-step="true"')).toBe(1);
    expect(after).toContain(`data-step-id="${second}"`);
    expect(after).not.toContain(`data-step-id="${first}"`);
  });

  it("shows Finish lesson on the last screen", async () => {
    const last = lesson?.steps.at(-1)?.id ?? "";
    const router = createMemoryRouter(buildRoutes({ includeDev: false }), {
      initialEntries: [`/learn/${LESSON_ID}?step=${last}`],
    });
    const html = await render(router);
    expect(html).toContain(`data-step-id="${last}"`);
    expect(html).toContain(">Finish lesson<");
  });

  it("answers an unknown lesson id with a not-found heading", async () => {
    const router = createMemoryRouter(buildRoutes({ includeDev: false }), {
      initialEntries: ["/learn/no-such-lesson"],
    });
    const html = await render(router);
    expect(html).toContain("No lesson called “no-such-lesson”");
  });
});

describe("frame helpers", () => {
  const steps = [
    { id: "a", stage: "hook" },
    { id: "b", stage: "see" },
  ] as const;

  it("opens the requested step, or the first one when it is unknown or missing", () => {
    expect(resolveSaved(steps, "b", null).index).toBe(1);
    expect(resolveSaved(steps, "zzz", null).index).toBe(0);
    expect(resolveSaved(steps, null, null).index).toBe(0);
  });

  it("builds the breadcrumb: Tracks / track / Part letter, or Home / Test fixture", () => {
    expect(lessonBreadcrumb({ track: "t01-the-game", fixture: false }, "The game", "A")).toEqual([
      { label: "Tracks", href: "/tracks" },
      { label: "The game", href: "/tracks/t01-the-game" },
      { label: "Part A" },
    ]);
    expect(lessonBreadcrumb({ track: "t01-the-game", fixture: true }, "The game", "A")).toEqual([
      { label: "Home", href: "/" },
      { label: "Test fixture" },
    ]);
  });

  it("names the track and part letter of a lesson", () => {
    expect(lessonPlace({ track: "t01-the-game", chapter: "part-a" })).toEqual({
      trackTitle: "The game",
      letter: "A",
    });
  });
});

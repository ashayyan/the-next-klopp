// @vitest-environment node
// The lesson frame's non-happy states (05-UI-SPEC "Loading and errors in the lesson", "Unknown ids",
// "Dev status badge", "Column spans by template"). The repo has no DOM test environment, so each
// state is checked through its static HTML; the loader is injected as a promise that stalls or fails.
// Vitest runs with `import.meta.env.DEV` true, which is the dev-server case.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router";
import { describe, expect, it } from "vitest";
import LessonPage from "../../routes/learn/LessonPage.tsx";
import { type LessonEntry, loadLesson } from "../lessons.ts";
import { LessonFrame, LessonStepRegion } from "./LessonFrame.tsx";
import { type LessonModule, settleLessonLoad } from "./load.ts";

const LESSON_ID = "fx-a-goal-in-ten-actions";
// The full spec (template, version, steps), as the route loader reads it; the index entry is too thin.
const fixture = (await loadLesson(LESSON_ID)) as LessonEntry;

const Body = () => <p>Body</p>;
const text = (html: string) => html.replace(/<[^>]+>/g, "");
const count = (html: string, needle: string) => html.split(needle).length - 1;

function renderFrame(
  load: Promise<LessonModule>,
  { lesson = fixture, url = `/learn/${LESSON_ID}` }: { lesson?: LessonEntry; url?: string } = {},
): string {
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[url]}>
      <LessonFrame
        lesson={lesson}
        load={load}
        context="The game, part A"
        breadcrumb={[{ label: "Home", href: "/" }, { label: "Test fixture" }]}
        trackTitle="The game"
        letter="A"
        chapterHref="/tracks/t01-the-game/part-a"
        next={null}
      />
    </MemoryRouter>,
  );
}

/** A chunk promise that is already rejected and recorded as such, as after a failed import. */
async function failedChunk(message: string): Promise<{ load: Promise<LessonModule> }> {
  const load = Promise.reject<LessonModule>(new Error(message));
  await settleLessonLoad(load);
  // Boxed: an async function would adopt (and rethrow) a returned rejected promise.
  return { load };
}

describe("loading the lesson chunk", () => {
  it("shows title, rail and breadcrumb with a status line and aria-busy on the step", () => {
    const html = renderFrame(new Promise<LessonModule>(() => {}));
    expect(html).toMatch(/<h1[^>]*>A goal in ten actions<\/h1>/);
    expect(html).toContain("data-step-rail");
    expect(html).toContain('aria-label="Breadcrumb"');
    expect(html).toMatch(
      /<div data-lesson-step="loading" aria-busy="true"[^>]*><p role="status"[^>]*>Loading the lesson…<\/p><\/div>/,
    );
  });

  it("uses no spinner, shimmer or animation", () => {
    const html = renderFrame(new Promise<LessonModule>(() => {}));
    expect(html).not.toMatch(/animate-|spin|shimmer|skeleton|data-loading-mark/i);
  });
});

describe("a lesson chunk that fails", () => {
  it("shows the danger panel with fixed copy and one Reload page action", async () => {
    const html = renderFrame(
      (await failedChunk("Failed to fetch dynamically imported module")).load,
    );
    expect(html).toContain('data-tone="danger"');
    expect(html).toContain("border-danger");
    expect(html).toMatch(/<h2[^>]*>This lesson didn’t load<\/h2>/);
    expect(text(html)).toContain(
      "The lesson file couldn’t be fetched. Reload the page; if the app was just updated, a reload picks up the new version.",
    );
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Reload page</);
    // The title and rail stay.
    expect(html).toMatch(/<h1[^>]*>A goal in ten actions<\/h1>/);
    expect(html).toContain("data-step-rail");
  });

  it("never renders the import error message", async () => {
    const html = renderFrame((await failedChunk("secret-internal-path /srv/chunk-ab12.js")).load);
    expect(html).not.toContain("secret-internal-path");
    expect(html).not.toContain("chunk-ab12");
  });

  it("renders the loading and ready states of the step region directly", () => {
    const loading = renderToStaticMarkup(<LessonStepRegion state={{ status: "loading" }} />);
    expect(loading).toContain("Loading the lesson…");
    const ready = renderToStaticMarkup(
      <LessonStepRegion state={{ status: "ready", Content: Body }} />,
    );
    expect(ready).toContain("<p>Body</p>");
  });
});

describe("an unknown lesson id", () => {
  function renderPage(id: string): string {
    return renderToStaticMarkup(
      <MemoryRouter initialEntries={[`/learn/${id}`]}>
        <Routes>
          <Route path="/learn/:lessonId" element={<LessonPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("shows the not-found h1, the body and Browse the tracks", () => {
    const html = renderPage("no-such-lesson");
    expect(html).toMatch(/<h1[^>]*tabindex="-1"[^>]*>No lesson called “no-such-lesson”<\/h1>/);
    expect(text(html)).toContain(
      "This build has no lesson with that id. It may still be a draft, or the link has a typo.",
    );
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Browse the tracks</);
    expect(html).toContain("<main");
  });

  it("renders the id as text, not markup", () => {
    const html = renderPage("%3Cscript%3Ealert(1)%3C%2Fscript%3E");
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("an unknown screen", () => {
  const ready = Promise.resolve<LessonModule>({ default: () => null });

  it("opens screen 1 with a polite line, not in the danger colour", () => {
    const html = renderFrame(ready, { url: `/learn/${LESSON_ID}?step=nope` });
    expect(html).toMatch(
      /<p role="status" class="[^"]*text-ink-muted[^"]*">No screen called “nope” in this lesson, so it opens at the start\.<\/p>/,
    );
    expect(html).toContain("Screen 1 of 9");
    const line = html.slice(
      html.indexOf("No screen called") - 80,
      html.indexOf("No screen called"),
    );
    expect(line).not.toContain("danger");
  });

  it("shows no line for a real or missing step", () => {
    const real = fixture.steps[1]?.id ?? "";
    expect(renderFrame(ready, { url: `/learn/${LESSON_ID}?step=${real}` })).not.toContain(
      "No screen called",
    );
    expect(renderFrame(ready)).not.toContain("No screen called");
  });
});

describe("dev badges and the unbuilt-template notice", () => {
  const ready = Promise.resolve<LessonModule>({ default: () => null });

  it("marks a fixture lesson with Test fixture on the context line", () => {
    const html = renderFrame(ready);
    expect(html).toMatch(/data-badge="neutral"[^>]*>Test fixture</);
  });

  it("shows the status badge of a non-fixture draft in the dev build, and none when shipped", () => {
    const html = renderFrame(ready, { lesson: { ...fixture, fixture: false, status: "draft" } });
    expect(html).toMatch(/data-badge="neutral"[^>]*>Draft</);
    const shipped = renderFrame(ready, {
      lesson: { ...fixture, fixture: false, status: "shipped" },
    });
    expect(shipped).not.toContain("data-badge");
  });

  it("notes an unbuilt template and still lays the lesson out as a concept", () => {
    const html = renderFrame(ready, {
      lesson: { ...fixture, fixture: false, status: "draft", template: "case-study" },
    });
    expect(text(html)).toContain(
      "Template “case-study” is not built yet; showing the concept layout.",
    );
    expect(html).toContain('data-template="case-study"');
  });

  it("has no notice for a built template", () => {
    expect(text(renderFrame(ready))).not.toContain("is not built yet");
  });
});

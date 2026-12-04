// @vitest-environment node
// The interaction slot's states (05-UI-SPEC "Interaction slot", UI Considerations rows "Interaction
// slot", "Interaction" error). No DOM test environment: each state is checked through its static
// HTML with an injected registry; the error boundary's methods are called directly because React
// error boundaries do not run on the server. Vitest runs with `import.meta.env.DEV` true.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it, vi } from "vitest";
import type { InteractionEntry, LazyInteraction } from "../../interactions/registry.ts";
import { quizChoiceProps } from "../../interactions/schemas.ts";
import { findLesson, type LessonEntry } from "../lessons.ts";
import {
  ACTIVITY_ERROR_BODY,
  ACTIVITY_ERROR_HEADING,
  InteractionSlot,
  type InteractionSlotProps,
  interactionProblem,
  invalidPropsNotice,
  LOADING_ACTIVITY,
  SlotErrorBoundary,
  TEXT_VERSION,
  TEXT_VERSION_KEY,
  unknownInteractionNotice,
} from "./InteractionSlot.tsx";
import { LessonFrame } from "./LessonFrame.tsx";
import type { LessonModule } from "./load.ts";

const Main = (() => <p data-main>Main version</p>) as unknown as LazyInteraction;
const Fallback = (() => <p data-fallback>Text version body</p>) as unknown as LazyInteraction;
const Stalled = (() => {
  throw new Promise(() => {});
}) as unknown as LazyInteraction;

const withFallback: InteractionEntry = {
  id: "two-versions",
  props: quizChoiceProps,
  component: Main,
  fallback: Fallback,
  oracle: "tests/oracles/two-versions.ts",
};
const sameOnly: InteractionEntry = { ...withFallback, id: "one-version", fallback: "same" };
const stalled: InteractionEntry = { ...withFallback, id: "stalled", component: Stalled };
const ENTRIES = [withFallback, sameOnly, stalled];

const text = (html: string) => html.replace(/<[^>]+>/g, "");

function slot(overrides: Partial<InteractionSlotProps> = {}): string {
  return renderToStaticMarkup(
    <MemoryRouter>
      <InteractionSlot
        interaction={{ id: "two-versions", props: { itemId: "q-one" } }}
        stepId="lock-in-quiz"
        headingId="step-heading-lock-in-quiz"
        quiz={[]}
        steps={[]}
        forceFallback={false}
        onDone={() => {}}
        visit={new Map()}
        entries={ENTRIES}
        {...overrides}
      />
    </MemoryRouter>,
  );
}

describe("slot region", () => {
  it("is a group named by the step heading, carrying the registry id", () => {
    expect(slot()).toMatch(
      /^<div data-interaction="two-versions" role="group" aria-labelledby="step-heading-lock-in-quiz"/,
    );
  });
});

describe("Text version switch", () => {
  it("shows when the fallback is a separate component, first in the slot, off by default", () => {
    const html = slot();
    expect(html).toContain('role="switch"');
    // The first control in the slot's markup is the switch.
    const firstControl = /<(button|input|a|select|textarea)\b[^>]*>/.exec(html)?.[0] ?? "";
    expect(firstControl).toContain('role="switch"');
    expect(text(html)).toContain(TEXT_VERSION);
    expect(html).toMatch(/role="switch"[^>]*aria-checked="false"/);
    expect(html).toContain("data-main");
    expect(html).not.toContain("data-fallback");
  });

  it("is not shown when the main component is its own text version", () => {
    const html = slot({ interaction: { id: "one-version", props: { itemId: "q-one" } } });
    expect(html).not.toContain('role="switch"');
    expect(text(html)).not.toContain(TEXT_VERSION);
    expect(html).toContain("data-main");
  });

  it("is checked by ?fallback=1 and renders the fallback", () => {
    const html = slot({ forceFallback: true });
    expect(html).toMatch(/role="switch"[^>]*aria-checked="true"/);
    expect(html).toContain("data-fallback");
    expect(html).not.toContain("data-main");
  });

  it("keeps its state for the lesson visit (the visit memory)", () => {
    const html = slot({ visit: new Map([[TEXT_VERSION_KEY, true]]) });
    expect(html).toMatch(/role="switch"[^>]*aria-checked="true"/);
    expect(html).toContain("data-fallback");
  });
});

describe("loading", () => {
  it("shows the status line while the lazy component loads", () => {
    const html = slot({ interaction: { id: "stalled", props: { itemId: "q-one" } } });
    expect(html).toContain(
      `<p role="status" data-activity-loading="true" class="text-body">${LOADING_ACTIVITY}</p>`,
    );
  });
});

describe("an interaction that throws", () => {
  it("renders the danger panel inside the slot with the fixed copy and no primary", () => {
    const boundary = new SlotErrorBoundary({ onError: () => {}, children: null });
    boundary.state = SlotErrorBoundary.getDerivedStateFromError();
    const html = renderToStaticMarkup(<MemoryRouter>{boundary.render()}</MemoryRouter>);
    expect(html).toContain('data-tone="danger"');
    expect(html).toContain("border-danger");
    expect(html).toMatch(new RegExp(`<h2[^>]*>${ACTIVITY_ERROR_HEADING}</h2>`));
    expect(ACTIVITY_ERROR_HEADING).toBe("This activity didn’t load");
    expect(text(html)).toContain(
      "Reload the page. If it fails again, switch on Text version to carry on with the same task.",
    );
    expect(ACTIVITY_ERROR_BODY).toBe(
      "Reload the page. If it fails again, switch on Text version to carry on with the same task.",
    );
    expect(html).not.toContain('data-variant="primary"');
  });

  it("marks the step done, so the CTA appears and the learner is never stuck", () => {
    const onError = vi.fn();
    const boundary = new SlotErrorBoundary({ onError, children: null });
    boundary.componentDidCatch(new Error("boom"));
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it("renders its children until something throws", () => {
    const boundary = new SlotErrorBoundary({ onError: () => {}, children: <p>fine</p> });
    expect(renderToStaticMarkup(boundary.render())).toBe("<p>fine</p>");
  });
});

describe("registry problems (dev only notices)", () => {
  it("names an unknown id", () => {
    expect(interactionProblem({ id: "no-such", props: {} }, ENTRIES)).toEqual({
      kind: "unknown",
    });
    const html = slot({ interaction: { id: "no-such", props: {} } });
    expect(text(html)).toContain(
      "No interaction called “no-such” is registered. Add it to src/interactions/registry.ts or fix the id in lesson.json.",
    );
    expect(unknownInteractionNotice("no-such")).toBe(
      "No interaction called “no-such” is registered. Add it to src/interactions/registry.ts or fix the id in lesson.json.",
    );
  });

  it("names the first schema issue of invalid props", () => {
    const problem = interactionProblem({ id: "two-versions", props: { itemId: 7 } }, ENTRIES);
    expect(problem?.kind).toBe("props");
    const issue = problem?.kind === "props" ? problem.issue : "";
    expect(issue).toMatch(/^itemId: /);
    const html = slot({ interaction: { id: "two-versions", props: { itemId: 7 } } });
    expect(text(html)).toContain(
      `The settings for “two-versions” don’t match its schema: ${issue}. Run npm run validate for the full list.`,
    );
    expect(invalidPropsNotice("x", "a: b")).toBe(
      "The settings for “x” don’t match its schema: a: b. Run npm run validate for the full list.",
    );
  });

  it("has no problem for a registered id with valid props", () => {
    expect(interactionProblem({ id: "two-versions", props: { itemId: "q-one" } }, ENTRIES)).toBe(
      null,
    );
  });
});

describe("in the lesson frame", () => {
  const fixture = findLesson("fx-a-goal-in-ten-actions") as LessonEntry;
  const stalledChunk = new Promise<LessonModule>(() => {});
  const frame = (lesson: LessonEntry, step: string) =>
    renderToStaticMarkup(
      <MemoryRouter initialEntries={[`/learn/${lesson.id}?step=${step}`]}>
        <LessonFrame
          lesson={lesson}
          load={stalledChunk}
          context="The game, part A"
          breadcrumb={[{ label: "Home", href: "/" }]}
          trackTitle="The game"
          letter="A"
          chapterHref="/tracks/t01-the-game/part-a"
          next={null}
        />
      </MemoryRouter>,
    );

  it("puts the slot in the visual region after the <Visual> target and hides the CTA", () => {
    const html = frame(fixture, "lock-in-quiz");
    const visual = html.indexOf('data-region="visual"');
    const target = html.indexOf("data-visual-target");
    const group = html.indexOf('data-interaction="quiz-choice"');
    expect(visual).toBeGreaterThan(-1);
    expect(target).toBeGreaterThan(visual);
    expect(group).toBeGreaterThan(target);
    expect(html.indexOf('data-region="tail"')).toBeGreaterThan(group);
    expect(html).not.toMatch(/data-step-nav[\s\S]*data-variant="primary"/);
  });

  it("shows the CTA when the step's interaction cannot render (unknown id)", () => {
    const broken: LessonEntry = {
      ...fixture,
      steps: fixture.steps.map((s) =>
        s.id === "lock-in-quiz" ? { ...s, interaction: { id: "no-such", props: {} } } : s,
      ),
    };
    const html = frame(broken, "lock-in-quiz");
    expect(html).toMatch(/data-step-nav[\s\S]*data-variant="primary"/);
  });
});

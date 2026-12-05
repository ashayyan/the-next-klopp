// The lesson frame layout per template and screen kind (05-UI-SPEC "Layout per width", "Column
// spans by template", "Text-only screens", "Question screens"). Below 1280 px (`xl`) the frame is one
// column in DOM order: heading, body, visual and interaction, legend, source, nav (amended
// 2026-11-29 so tab order equals visual order, WCAG 1.3.2 and 2.4.3). The reading wrapper, the step
// and the tail (legend, source, nav) are `display: contents` there; from 1280 px the grid places
// the step and the tail in the reading columns and the visual in the centre columns by explicit
// column and row, so DOM order and visual order differ only by a column change.
// Literal class strings only: Tailwind generates the classes it can read in the source.
import type { LessonTemplate } from "../../schemas/lesson.ts";

export type BuiltTemplate = "concept" | "simulation" | "data-lab" | "regulation" | "case-study";

/**
 * visual: a pitch or chart (and its interaction) in the centre; at 375 the heading comes before the
 * visual and the body after it, at 768 the visual comes first.
 * question: a quiz, prediction or ordering task; below 1280 px the body comes before it.
 * text-only: no visual and no interaction (hook and connect); the step sits in the centre columns.
 */
export type ScreenKind = "visual" | "question" | "text-only";

export interface TemplateLayout {
  /** Columns 1-2 from 1280 px: the vertical rail. */
  rail: string;
  /** The visual region (pitch, chart, interaction). */
  centre: string;
  /** The step region (heading and body), row 2 of the reading columns. */
  reading: string;
  /**
   * Legend, source line and nav, row 3 of the reading columns. On visual and question screens the
   * nav follows the source line (reading-column flow, amended 2026-11-29 after the Phase 5 UI
   * review), so the CTA sits under what the learner just read, not at the foot of a tall visual.
   */
  tail: string;
  /** Text-only screens: the step region in the centre columns. */
  textStep: string;
  /** Text-only screens: the source line and the nav together, rows 2-3 of the reading columns. */
  textTail: string;
  /**
   * The pinned-figure classes of a scrollytelling template on its visual screens (DESIGN.md §6:
   * the figure pins under the app bar at at most 45 % of the viewport height below 768 px and
   * 50 % from it). Empty for templates without a pinned figure.
   */
  pin?: string;
}

const RAIL = "xl:col-start-1 xl:col-span-2 xl:row-start-1 xl:row-span-3";

/** 1440 spans rail / centre / reading: concept 2 / 7 / 3; the others 2 / 6 / 4. */
export const LAYOUT: Readonly<Record<BuiltTemplate, TemplateLayout>> = {
  concept: {
    rail: RAIL,
    centre: "xl:col-start-3 xl:col-span-7 xl:row-start-2",
    reading: "xl:col-start-10 xl:col-span-3 xl:row-start-2",
    tail: "xl:col-start-10 xl:col-span-3 xl:row-start-3",
    textStep: "xl:col-start-3 xl:col-span-7 xl:row-start-2 xl:row-span-2",
    textTail: "xl:col-start-10 xl:col-span-3 xl:row-start-2 xl:row-span-2",
  },
  simulation: {
    rail: RAIL,
    centre: "xl:col-start-3 xl:col-span-6 xl:row-start-2",
    reading: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    tail: "xl:col-start-9 xl:col-span-4 xl:row-start-3",
    textStep: "xl:col-start-3 xl:col-span-6 xl:row-start-2 xl:row-span-2",
    textTail: "xl:col-start-9 xl:col-span-4 xl:row-start-2 xl:row-span-2",
  },
  "data-lab": {
    rail: RAIL,
    centre: "xl:col-start-3 xl:col-span-6 xl:row-start-2",
    reading: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    tail: "xl:col-start-9 xl:col-span-4 xl:row-start-3",
    textStep: "xl:col-start-3 xl:col-span-6 xl:row-start-2 xl:row-span-2",
    textTail: "xl:col-start-9 xl:col-span-4 xl:row-start-2 xl:row-span-2",
  },
  regulation: {
    rail: RAIL,
    centre: "xl:col-start-3 xl:col-span-6 xl:row-start-2",
    reading: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    tail: "xl:col-start-9 xl:col-span-4 xl:row-start-3",
    textStep: "xl:col-start-3 xl:col-span-6 xl:row-start-2 xl:row-span-2",
    textTail: "xl:col-start-9 xl:col-span-4 xl:row-start-2 xl:row-span-2",
  },
  "case-study": {
    rail: RAIL,
    centre: "xl:col-start-3 xl:col-span-6 xl:row-start-2",
    reading: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    tail: "xl:col-start-9 xl:col-span-4 xl:row-start-3",
    textStep: "xl:col-start-3 xl:col-span-6 xl:row-start-2 xl:row-span-2",
    textTail: "xl:col-start-9 xl:col-span-4 xl:row-start-2 xl:row-span-2",
    pin: "sticky top-6 max-h-[45dvh] md:max-h-[50dvh]",
  },
};

/** True for the four templates Phase 5 builds; the other three open in the concept frame. */
export function isBuiltTemplate(template: LessonTemplate): template is BuiltTemplate {
  return Object.hasOwn(LAYOUT, template);
}

/** Templates not built in Phase 5 render in the concept frame (05-UI-SPEC column spans table). */
export function layoutFor(template: LessonTemplate): TemplateLayout {
  return isBuiltTemplate(template) ? LAYOUT[template] : LAYOUT.concept;
}

/** Interactions that ask a question: below 1280 px the learner reads the task first. */
export const QUESTION_INTERACTIONS: readonly string[] = [
  "quiz-choice",
  "predict-then-reveal",
  "order-sequence",
];

export function screenKind(hasVisual: boolean, interactionId: string | undefined): ScreenKind {
  if (interactionId !== undefined && QUESTION_INTERACTIONS.includes(interactionId)) {
    return "question";
  }
  if (!hasVisual && interactionId === undefined) return "text-only";
  return "visual";
}

/** The outer frame: one column with region gaps below 1280 px, the 12-column grid from 1280 px. */
export const FRAME =
  "flex flex-col gap-4 px-4 pt-4 pb-16 md:gap-6 md:px-6 md:pt-6 xl:grid xl:grid-cols-12 xl:grid-rows-[auto_auto_1fr] xl:gap-8 xl:px-8 xl:pt-12";

export const HEADER = "xl:col-start-3 xl:col-span-10 xl:row-start-1";

/**
 * The lesson title's size. Display on the first screen at every width; after it, below 768 px the
 * title drops to the Heading step, so a two-line Display title no longer pushes each task below the
 * fold on a phone (amended 2026-11-29 after the Phase 5 UI review, fix 9). From 768 px it stays
 * Display. It is still the page's one h1.
 */
export function titleSizeClass(index: number): string {
  return index === 0 ? "text-display" : "text-heading md:text-display";
}

export interface ScreenClasses {
  rail: string;
  header: string;
  centre: string;
  reading: string;
  step: string;
  heading: string;
  body: string;
  /** The Notation legend of a pitch on the screen (empty and hidden otherwise). */
  legend: string;
  /** Wraps the legend, source line and nav. */
  tail: string;
  source: string;
  nav: string;
  /** The "Loading the lesson…" line stands where the step heading goes. */
  loading: string;
  /** The pinned-figure classes of the template (empty when the template pins nothing). */
  pin: string;
}

/** Every region's classes for one screen of a lesson with `template`. */
export function screenClasses(template: LessonTemplate, kind: ScreenKind): ScreenClasses {
  const t = layoutFor(template);
  if (kind === "text-only") {
    return {
      rail: t.rail,
      header: HEADER,
      centre: "hidden",
      reading: "contents",
      step: `flex max-w-prose flex-col gap-4 ${t.textStep}`,
      heading: "",
      body: "",
      legend: "hidden",
      tail: `contents xl:flex xl:min-w-0 xl:flex-col xl:gap-8 ${t.textTail}`,
      source: "empty:hidden",
      nav: "xl:mt-auto",
      loading: t.textStep,
      pin: "",
    };
  }
  return {
    rail: t.rail,
    header: HEADER,
    centre: `flex min-w-0 flex-col gap-4 empty:hidden md:gap-6 xl:gap-8 ${t.centre} xl:row-span-2`,
    reading: "contents",
    step: `contents xl:flex xl:min-w-0 xl:flex-col xl:gap-4 ${t.reading}`,
    heading: "",
    body: "",
    legend: "empty:hidden",
    tail: `contents xl:flex xl:min-w-0 xl:flex-col xl:gap-8 ${t.tail}`,
    source: "empty:hidden",
    nav: "",
    loading: t.reading,
    pin: t.pin ?? "",
  };
}

// The lesson frame layout per template and screen kind (05-UI-SPEC "Layout per width", "Column
// spans by template", "Text-only screens", "Question screens"). DOM order is the 1440 reading order;
// below 1280 px (`xl`) the centre and reading columns and the step region are `display: contents`,
// so CSS `order` gives the 375 and 768 sequences, as the Phase 4 floodlit screens do.
// Literal class strings only: Tailwind generates the classes it can read in the source.
import type { LessonTemplate } from "../../schemas/lesson.ts";

export type BuiltTemplate = "concept" | "simulation" | "data-lab" | "regulation";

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
  /** Step, legend, source line and nav. */
  reading: string;
  /** Text-only screens: the step region in the centre columns. */
  textStep: string;
  /** Text-only screens: the source line and the nav in the reading columns. */
  textSource: string;
  textNav: string;
}

const RAIL = "order-1 xl:order-none xl:col-start-1 xl:col-span-2 xl:row-start-1 xl:row-span-3";

/** 1440 spans rail / centre / reading: concept 2 / 7 / 3; the others 2 / 6 / 4. */
export const LAYOUT: Readonly<Record<BuiltTemplate, TemplateLayout>> = {
  concept: {
    rail: RAIL,
    centre: "xl:col-start-3 xl:col-span-7 xl:row-start-2",
    reading: "xl:col-start-10 xl:col-span-3 xl:row-start-2",
    textStep: "xl:col-start-3 xl:col-span-7 xl:row-start-2 xl:row-span-2",
    textSource: "xl:col-start-10 xl:col-span-3 xl:row-start-2",
    textNav: "xl:col-start-10 xl:col-span-3 xl:row-start-3 xl:self-end",
  },
  simulation: {
    rail: RAIL,
    centre: "xl:col-start-3 xl:col-span-6 xl:row-start-2",
    reading: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    textStep: "xl:col-start-3 xl:col-span-6 xl:row-start-2 xl:row-span-2",
    textSource: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    textNav: "xl:col-start-9 xl:col-span-4 xl:row-start-3 xl:self-end",
  },
  "data-lab": {
    rail: RAIL,
    centre: "xl:col-start-3 xl:col-span-6 xl:row-start-2",
    reading: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    textStep: "xl:col-start-3 xl:col-span-6 xl:row-start-2 xl:row-span-2",
    textSource: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    textNav: "xl:col-start-9 xl:col-span-4 xl:row-start-3 xl:self-end",
  },
  regulation: {
    rail: RAIL,
    centre: "xl:col-start-3 xl:col-span-6 xl:row-start-2",
    reading: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    textStep: "xl:col-start-3 xl:col-span-6 xl:row-start-2 xl:row-span-2",
    textSource: "xl:col-start-9 xl:col-span-4 xl:row-start-2",
    textNav: "xl:col-start-9 xl:col-span-4 xl:row-start-3 xl:self-end",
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
  "flex flex-col gap-4 px-4 pt-4 pb-16 md:gap-6 md:px-6 md:pt-6 xl:grid xl:grid-cols-12 xl:gap-8 xl:px-8 xl:pt-12";

export const HEADER = "order-2 xl:order-none xl:col-start-3 xl:col-span-10 xl:row-start-1";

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
  source: string;
  nav: string;
  /** The "Loading the lesson…" line stands where the step heading goes. */
  loading: string;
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
      step: `order-3 flex max-w-prose flex-col gap-4 xl:order-none ${t.textStep}`,
      heading: "",
      body: "",
      legend: "hidden",
      source: `order-7 empty:hidden xl:order-none ${t.textSource}`,
      nav: `order-8 xl:order-none ${t.textNav}`,
      loading: `order-3 xl:order-none ${t.textStep}`,
    };
  }
  const question = kind === "question";
  return {
    rail: t.rail,
    header: HEADER,
    centre: `${question ? "order-5" : "order-4 md:order-3"} flex min-w-0 flex-col gap-4 empty:hidden md:gap-6 xl:order-none xl:gap-8 ${t.centre}`,
    reading: `contents xl:flex xl:min-w-0 xl:flex-col xl:gap-8 ${t.reading}`,
    step: "contents xl:flex xl:flex-col xl:gap-4",
    heading: question ? "order-3 xl:order-none" : "order-3 md:order-4 xl:order-none",
    body: question ? "order-4 xl:order-none" : "order-5 xl:order-none",
    legend: "order-6 empty:hidden xl:order-none",
    source: "order-7 empty:hidden xl:order-none",
    nav: "order-8 xl:order-none xl:mt-auto",
    loading: "order-3 xl:order-none",
  };
}

// Libero's app tools (BUD-03, CONTEXT D-02). Four read the learner's own study record and run
// without asking; three act and run only after one tap in the panel. The argument schemas below are
// the contract with the page: src/companion/tools.ts holds the same schemas in zod, and a test keeps
// `z.toJSONSchema` of each equal to these. Sent to Ollama as `tools`, the lesson ids become an enum of
// the shipped lessons, so the model cannot spell another; the page still refuses an id its build does
// not have (the page decides, not the model).
import { stripInvisible } from "../grounding/scan.ts";
import type { Catalogue } from "./catalogue.ts";

export const READ_TOOLS = [
  "get_progress",
  "get_due_cards",
  "get_quiz_results",
  "get_confusion_notes",
] as const;
export const ACT_TOOLS = ["open_lesson", "start_review", "log_confusion"] as const;
export type ReadTool = (typeof READ_TOOLS)[number];
export type ActTool = (typeof ACT_TOOLS)[number];
export type ToolName = ReadTool | ActTool;
export const TOOL_NAMES: readonly ToolName[] = [...READ_TOOLS, ...ACT_TOOLS];

export const isToolName = (name: unknown): name is ToolName =>
  typeof name === "string" && (TOOL_NAMES as readonly string[]).includes(name);
export const needsConfirm = (name: ToolName): name is ActTool =>
  (ACT_TOOLS as readonly string[]).includes(name);

/** Ids of lessons and steps: lower-case kebab, as in the content. */
export const KEBAB_PATTERN = "^[a-z0-9]+(?:-[a-z0-9]+)*$";
const KEBAB = new RegExp(KEBAB_PATTERN);
/** Longest confusion note, the same as the panel's "I'm confused here" box. */
export const MAX_NOTE_CHARS = 1000;

type Schema = Record<string, unknown>;
const kebab: Schema = { type: "string", maxLength: 80, pattern: KEBAB_PATTERN };
const empty: Schema = { type: "object", properties: {}, additionalProperties: false };

/** The argument schema of each tool, without the lesson-id enum (the shared contract). */
export const ARG_SCHEMAS: Record<ToolName, Schema> = {
  get_progress: empty,
  get_due_cards: empty,
  get_quiz_results: empty,
  get_confusion_notes: empty,
  open_lesson: {
    type: "object",
    properties: { id: kebab, stepId: kebab },
    required: ["id"],
    additionalProperties: false,
  },
  start_review: empty,
  log_confusion: {
    type: "object",
    properties: {
      lessonId: kebab,
      stepId: kebab,
      text: { type: "string", minLength: 1, maxLength: MAX_NOTE_CHARS },
    },
    required: ["lessonId", "text"],
    additionalProperties: false,
  },
};

const DESCRIPTIONS: Record<ToolName, string> = {
  get_progress:
    "Read the learner's own study record in this app: lessons done and started, what they studied last, and the lesson and step they are on.",
  get_due_cards: "Read how many of the learner's review cards are due today, and their topics.",
  get_quiz_results: "Read the learner's last 10 quiz answers: lesson, right or wrong.",
  get_confusion_notes: "Read the learner's own 'I'm confused here' notes, newest first.",
  open_lesson:
    "Open one lesson, optionally at a step. The learner confirms with one tap before it opens.",
  start_review: "Open today's review. The learner confirms with one tap before it opens.",
  log_confusion:
    "Save an 'I'm confused here' note on a lesson, in the learner's own words. The learner confirms with one tap before it is saved.",
};

const PARAM_NOTES: Partial<Record<ToolName, Record<string, string>>> = {
  open_lesson: {
    id: "The lesson id.",
    stepId: "A step id of that lesson, only if the learner named one.",
  },
  log_confusion: {
    lessonId: "The lesson id the note is about.",
    stepId: "A step id of that lesson, only if the learner named one.",
    text: "The note, in the learner's own words.",
  },
};

/** The `tools` array for Ollama: each schema with a description and the lesson-id enum. */
export function ollamaTools(catalogue: Catalogue): Record<string, unknown>[] {
  const ids = catalogue.lessons.map((l) => l.id);
  return TOOL_NAMES.map((name) => {
    const schema = structuredClone(ARG_SCHEMAS[name]) as {
      properties: Record<string, Schema>;
    };
    for (const [key, prop] of Object.entries(schema.properties)) {
      const note = PARAM_NOTES[name]?.[key];
      if (note) prop.description = note;
      if ((key === "id" || key === "lessonId") && ids.length > 0) prop.enum = ids;
    }
    return {
      type: "function",
      function: { name, description: DESCRIPTIONS[name], parameters: schema },
    };
  });
}

export type ToolArgs =
  | Record<string, never>
  | { id: string; stepId?: string }
  | { lessonId: string; stepId?: string; text: string };

/**
 * The model's arguments for one tool, cleaned, or null when they cannot be used. Extra keys are
 * dropped (the page's schema is strict); a step id that is not kebab is dropped; a note is cleaned
 * of invisible characters and cut to the limit.
 */
export function checkArgs(name: ToolName, raw: unknown): ToolArgs | null {
  const args =
    typeof raw === "string"
      ? (() => {
          try {
            return JSON.parse(raw) as unknown;
          } catch {
            return null;
          }
        })()
      : raw;
  const value = (
    typeof args === "object" && args !== null && !Array.isArray(args) ? args : {}
  ) as Record<string, unknown>;
  const kebabOrNull = (v: unknown) =>
    typeof v === "string" && v.length <= 80 && KEBAB.test(v) ? v : null;
  if (name === "open_lesson") {
    const id = kebabOrNull(value.id);
    if (id === null) return null;
    const stepId = kebabOrNull(value.stepId);
    return stepId === null ? { id } : { id, stepId };
  }
  if (name === "log_confusion") {
    const lessonId = kebabOrNull(value.lessonId);
    const text =
      typeof value.text === "string"
        ? stripInvisible(value.text).replace(/\s+/g, " ").trim().slice(0, MAX_NOTE_CHARS)
        : "";
    if (lessonId === null || text === "") return null;
    const stepId = kebabOrNull(value.stepId);
    return stepId === null ? { lessonId, text } : { lessonId, stepId, text };
  }
  return {};
}

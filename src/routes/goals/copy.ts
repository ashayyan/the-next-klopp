// Every string of the goals page (07-UI-SPEC "Goals", D-28..D-30), in one place so tests and the walker
// read the same words. Typographic apostrophes (’) are the app's own. Nothing here names a date, a
// deadline, a count to reach or a thing that can be missed (D-29).
import type { GOAL_PLAN_ACTIONS } from "../../progress/schema.ts";

export type PlanAction = (typeof GOAL_PLAN_ACTIONS)[number];

export const GOALS_TITLE = "Your goals";
export const GOALS_INTRO = "Nothing here is required. Fill in what helps, and change it any time.";
export const LOADING = "Loading…";

export const ROLE_HEADING = "Your target role";
export const TARGET_LABEL = "Target role";
export const SECOND_LABEL = "Second role (optional)";
export const NOT_CHOSEN = "Not chosen yet";
export const NO_SECOND = "None";
export const SENIOR_ROLES = "Senior roles";
export const SUPPORTING_ROLES = "Supporting roles";
export const TARGET_NOTE = "Your target role is marked on the Role Map.";
export const OPEN_ROLE_MAP = "Open the Role Map";

export const WHY_HEADING = "Why this matters to you";
export const WHY_LABEL = "Why this matters to me";
export const WHY_MAX = 280;
export const WHY_COUNTER_FROM = 240;

export const PLAN_HEADING = "A study plan (optional)";
export const PLAN_WHEN_WORD = "When";
export const PLAN_WHEN_LABEL = "When or where";
export const PLAN_WHEN_MAX = 60;
export const PLAN_WILL_WORD = "I will";
export const PLAN_HELPER =
  "Plans in this form help many people follow through. Studies with ADHD are few.";

export const PLAN_ACTION_LABEL: Readonly<Record<PlanAction, string>> = {
  "open-short-session": "open a short session",
  "do-reviews": "do today’s reviews",
  "start-next-lesson": "start the next lesson",
};

export const PFSA_HEADING = "PFSA courses";
export const PFSA_NOT_ANSWERED = "Not answered yet.";
export const PFSA_EMPTY_HERE = "Tick at least one box. Your last saved answer stays until you do.";

export const SAVED_TOAST = "Saved on this computer.";
export const SAVE_ERROR =
  "Your goals couldn’t be saved. Copy what you typed somewhere safe, then reload the page.";

/** "{n} characters left", from the 240th character. */
export const charactersLeft = (n: number): string =>
  n === 1 ? "1 character left" : `${n} characters left`;

/** The plan as a sentence, once both fields are set. */
export const planPreview = (when: string, action: PlanAction): string =>
  `When ${when}, I will ${PLAN_ACTION_LABEL[action]}.`;

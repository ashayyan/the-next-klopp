// Every Start Here string of 07-05 (07-UI-SPEC "Copywriting Contract"), in one place so the placement
// copy lint reads them and the walker asserts the same words. Typographic apostrophes (’) and the
// em dash are the app's own. Nothing here says how many answers were right: no score, no
// percentage, no grade (D-21); the one allowed phrase is "no score" (UI-SPEC "Decided").
import type { Cell, ConceptState } from "./classify.ts";

export { GUESS_SOURCE_ID } from "./sourceIds.ts";

/** Questions in one part. */
export const QUESTIONS_PER_PART = 6;

// ---- intro ----------------------------------------------------------------------------------------
export const INTRO_TITLE = "Find your starting point";
export const INTRO_BODY =
  "4 short parts, about 3 minutes each, no score. Take them in any order, on any day.";
export const INTRO_GUESS = "A guess is fine here. Even a wrong guess helps you learn it.";
export const INTRO_EFFECT =
  "Your answers mark lessons you can skip to the quick check. Every lesson stays open.";
export const INTRO_ALL_DONE = "Every part is done. Retake any part from your map.";
export const INTRO_COMING = "This part of Start here is coming next.";
export const UNKNOWN_PART = "This part doesn’t exist. Pick one from the list.";
export const LOADING = "Loading…";
export const SEE_YOUR_MAP = "See your map";
export const IN_PROGRESS = "In progress";
export const FINISHED = "Finished";
export const PART_LINE = "6 questions, about 3 min.";
export const LOAD_ERROR_HEADING = "The placement questions didn’t load";
export const LOAD_ERROR_BODY =
  "Reload the page. If it happens again, run npm run validate and read its message.";

export const partLabel = (n: number, title: string): string => `Part ${n}: ${title}`;
export const startLabel = (n: number, title: string): string => `Start part ${n}: ${title}`;
export const resumeLabel = (n: number, title: string): string => `Resume part ${n}: ${title}`;

// ---- item -----------------------------------------------------------------------------------------
export const STOP_FOR_NOW = "Stop for now";
export const NOT_SURE_YET = "Not sure yet";
export const HOW_SURE = "How sure are you?";
export const IM_SURE = "I’m sure";
export const HALF_GUESSING = "Half guessing";
export const NEXT_QUESTION = "Next question";
export const FINISH_THIS_PART = "Finish this part";
export const PICKED_UP = "Picked up where you left off.";
export const SAVE_ERROR =
  "This answer couldn’t be saved. Your choice is still on screen; reload the page and answer again.";
export const TEXT_VERSION_NOTE = "Text version";

export const questionLine = (n: number, title: string, i: number): string =>
  `${partLabel(n, title)}. Question ${i} of ${QUESTIONS_PER_PART}.`;

// ---- feedback -------------------------------------------------------------------------------------
export const YOUR_ANSWER = "Your answer";
export const THE_ANSWER = "The answer";

export const meetLine = (where: string): string => `You’ll meet this in: ${where}.`;

/** Line 1 of the feedback panel: the words and the icon, by cell. No cell reads as an alarm (D-19). */
export function feedbackHeading(cell: Cell): { icon: "check" | "cross" | null; text: string } {
  switch (cell) {
    case "S":
    case "G":
      return { icon: "check", text: "Correct" };
    case "W":
      return { icon: "cross", text: "Not quite — here is the answer" };
    case "M":
      return { icon: "cross", text: "Common mix-up — here is the answer" };
    case "N":
      return { icon: null, text: "Here is the answer." };
  }
}

// ---- map ------------------------------------------------------------------------------------------
export const MAP_TITLE = "Your starting-point map";
export const MAP_PROVISIONAL = "Provisional: change anything that looks wrong.";
export const MAP_EMPTY_BODY = "Your map appears after your first part. It takes about 3 minutes.";
export const MAP_EFFECT =
  "Lessons whose ideas are all known offer “Skip to the quick check”. Nothing is hidden.";
export const BACK_TO_HOME = "Back to home";
export const OVERRIDE_NOTE = "(you set this)";

export const partDone = (n: number): string => `Part ${n} done. Your map now includes it.`;
export const laneTitle = (n: number, title: string): string => `Track ${n}: ${title}`;
export const takePart = (n: number, title: string): string =>
  `Take part ${n}: ${title}, about 3 min`;
export const takePartAgain = (n: number): string => `Take part ${n} again`;

// ---- concept popover (07-08) ------------------------------------------------------------------------
export const I_KNOW_THIS = "I know this";
export const TEACH_ME = "Teach me";
export const USE_MY_ANSWERS = "Use my answers instead";
export const MISCONCEPTION_LINE = "You were sure about this one. Check it in the lesson.";
export const OVERRIDE_ERROR = "That change couldn’t be saved. Reload the page and try again.";

export const youChose = (option: string, sure: boolean): string =>
  `You chose “${option}” (${sure ? IM_SURE : HALF_GUESSING}).`;
export const youChoseNotSureYet = (): string => `You chose “${NOT_SURE_YET}”.`;
export const youMarkedPitch = (sure: boolean): string =>
  `You marked a spot on the pitch (${sure ? IM_SURE : HALF_GUESSING}).`;
export const conceptAnnouncement = (concept: string, word: string): string =>
  `${concept}: ${word}.`;

// ---- PFSA card (07-08, D-26) ------------------------------------------------------------------------
export const PFSA_QUESTION = "Have you started any PFSA course beyond Level 1?";
export const PFSA_HELPER = "Course names come from the PFSA public course list.";
export const PFSA_NONE = "None";
export const PFSA_NOT_SURE = "Not sure";
export const PFSA_SAVE = "Save answer";
export const PFSA_SKIP = "Skip this question";
export const PFSA_SAVED = "Answer saved.";
export const PFSA_EMPTY = "Tick at least one box, or press Skip this question.";
export const PFSA_SAVE_ERROR =
  "This answer couldn’t be saved. Your ticks are still on screen; try again.";

/** The words of a state, as the legend and every row show them. */
export const STATE_WORD: Readonly<Record<ConceptState, string>> = {
  known: "Known",
  shaky: "Shaky",
  new: "New",
  "not-checked": "Not checked",
};

/** The legend order: filled, half, ring, dotted. */
export const LEGEND_ORDER: readonly ConceptState[] = ["known", "shaky", "new", "not-checked"];

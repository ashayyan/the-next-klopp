// The generic Level 1 questions of "Practise with your own clip" (08-18, D-30, UI-SPEC "Your own clip"
// practice): short, about any clip, and with no answer key. Only the two pitch kinds a learner can
// answer on the panel (`tap-point` and `pick-zone`), at most 20 words each. The panel takes a
// `MissionQuestion`, so `ownClipQuestion` gives it one whose answer is a placeholder that is never
// graded, drawn or stored (the page passes `ungraded`).
import type { MissionQuestion } from "../schemas/watchGym.ts";

export interface OwnClipQuestion {
  id: string;
  /** The short name in the "Question" Select. */
  label: string;
  /** The question, at most 20 words. */
  prompt: string;
  kind: "tap-point" | "pick-zone";
}

export const OWN_CLIP_QUESTIONS: readonly OwnClipQuestion[] = [
  {
    id: "ball-at-shot",
    label: "The ball at the first shot",
    prompt: "Where is the ball when the first shot is taken?",
    kind: "tap-point",
  },
  {
    id: "keeper-on-pass",
    label: "The goalkeeper",
    prompt: "Where does the goalkeeper stand when the ball is played forward?",
    kind: "tap-point",
  },
  {
    id: "last-defender",
    label: "The last defender",
    prompt: "Where is the last defender when the pass is played?",
    kind: "tap-point",
  },
  {
    id: "restart-spot",
    label: "The restart",
    prompt: "Where does play restart after the whistle?",
    kind: "tap-point",
  },
  {
    id: "ball-side",
    label: "The side of the ball",
    prompt: "Which side of the pitch is the ball on when the move starts?",
    kind: "pick-zone",
  },
  {
    id: "attack-side",
    label: "The side of the attack",
    prompt: "Which side of the pitch does the team in possession attack down?",
    kind: "pick-zone",
  },
];

/** The reveal line of your own clip (UI-SPEC): no answer key, so the learner checks it. */
export const CHECK_YOURSELF =
  "Scrub back to the moment and compare your answer with the clip. There is no answer key for your own clip.";

/** The first question of the bank. */
export const FIRST_OWN_QUESTION: OwnClipQuestion = OWN_CLIP_QUESTIONS[0] as OwnClipQuestion;

export function findOwnQuestion(id: string): OwnClipQuestion {
  return OWN_CLIP_QUESTIONS.find((q) => q.id === id) ?? FIRST_OWN_QUESTION;
}

/**
 * The question as the pitch panel takes it. The answer is a placeholder: a spot at the centre, or the
 * four flank rows (so the Text version lists "Left wing" to "Right wing"). The page renders it
 * `ungraded`, so the placeholder is never drawn, graded, revealed or written to an attempt.
 */
export function ownClipQuestion(question: OwnClipQuestion): MissionQuestion {
  return {
    id: question.id,
    prompt: question.prompt,
    askAt: "before",
    answer:
      question.kind === "tap-point"
        ? { kind: "tap-point", x: 52.5, y: 34, tolerance: 1 }
        : {
            kind: "pick-zone",
            cells: ["c0-r0", "c1-r0", "c2-r0", "c3-r0", "c4-r0", "c5-r0"],
            zoneName: "Left wing",
          },
    revealText: CHECK_YOURSELF,
    sources: [],
  };
}

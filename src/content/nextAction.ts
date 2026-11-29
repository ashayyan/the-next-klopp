// The home next action (05-CONTEXT "Home next action before progress exists?"): the first shipped
// lesson in study order that is not yet completed and whose prerequisites are all completed. Pure, so a unit test covers it and
// Phase 6 swaps the `completed` set for real progress without touching the page.
import { TRACKS } from "./tracks.ts";

/** The fields of a lesson entry the selector reads. */
export interface NextActionLesson {
  id: string;
  title: string;
  track: string;
  chapter: string;
  concepts: readonly string[];
  prerequisites: readonly string[];
  durationMin: number;
  status: string;
  fixture: boolean;
}

export interface NextAction<L extends NextActionLesson = NextActionLesson> {
  lesson: L;
  trackTitle: string;
  partLetter: string;
  minutes: number;
  /** The first concept's summary, at most 30 words, cut at a sentence end. */
  summary: string;
}

const MAX_SUMMARY_WORDS = 30;

/** The text cut at the last sentence end within 30 words (the whole text when it is shorter). */
export function trimSummary(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= MAX_SUMMARY_WORDS) return words.join(" ");
  const head = words.slice(0, MAX_SUMMARY_WORDS);
  let end = -1;
  head.forEach((word, i) => {
    if (/[.!?]["”’)]?$/.test(word)) end = i;
  });
  if (end >= 0) return head.slice(0, end + 1).join(" ");
  // One sentence longer than the limit: cut at the limit and close it.
  return `${head.join(" ").replace(/[,;:\s]+$/, "")}.`;
}

/**
 * The first shipped, non-fixture lesson in `order` whose prerequisites are all in `completed`, with
 * the words the home page shows; `null` when there is none (the Phase 5 production state).
 */
export function nextAction<L extends NextActionLesson>(
  lessons: readonly L[],
  order: readonly string[],
  completed: ReadonlySet<string>,
  conceptSummaries: Readonly<Record<string, string>> = {},
): NextAction<L> | null {
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  for (const id of order) {
    const lesson = byId.get(id);
    if (!lesson || lesson.fixture || lesson.status !== "shipped") continue;
    // A finished lesson is never its own next step.
    if (completed.has(id)) continue;
    if (!lesson.prerequisites.every((p) => completed.has(p))) continue;
    const firstConcept = lesson.concepts[0];
    const summary =
      firstConcept !== undefined && Object.hasOwn(conceptSummaries, firstConcept)
        ? trimSummary(conceptSummaries[firstConcept] ?? "")
        : "";
    return {
      lesson,
      trackTitle: TRACKS.find((t) => t.id === lesson.track)?.title ?? lesson.track,
      partLetter: lesson.chapter.replace(/^part-/, "").toUpperCase(),
      minutes: lesson.durationMin,
      summary,
    };
  }
  return null;
}

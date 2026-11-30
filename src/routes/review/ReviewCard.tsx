// One review card (06-UI-SPEC "Review /review", items 3 to 8): the muted "From “{lesson}”" line, the
// question as the `h2`, the item's own interaction in review mode, and after the answer the one
// primary "Next card" ("Finish for today" on the last card). The page owns the queue and the
// storage; this component only shows one card and reports the answer. Grading is automatic and
// nothing here shows the rating (D-26). The card's sources and glossary terms come from its lesson's
// meta chunk (08-01), never the shell.
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLessonMeta } from "../../content/lessonMeta.ts";
import type { LessonEntry } from "../../content/lessons.ts";
import { ClaimScopeContext, metaScope } from "../../content/mdx/claimContext.ts";
import { InteractionSlot } from "../../content/runtime/InteractionSlot.tsx";
import type { AnswerReport } from "../../interactions/types.ts";
import type { CardRow } from "../../progress/schema.ts";
import type { QuizItem } from "../../schemas/lesson.ts";
import { Button } from "../../ui/Button.tsx";

export const NEXT_CARD = "Next card";
export const FINISH_FOR_TODAY = "Finish for today";

/** The registered interaction that shows each kind of review item. */
export const INTERACTION_OF: Readonly<Record<CardRow["itemType"], string>> = {
  choice: "quiz-choice",
  "tap-pitch": "tap-pitch",
  "arrange-shape": "arrange-shape",
};

export interface ReviewCardProps {
  card: CardRow;
  lesson: Pick<LessonEntry, "id" | "title" | "quiz" | "steps">;
  item: QuizItem;
  /** The last card of today's queue: its button reads "Finish for today". */
  last: boolean;
  /** Move the focus to the question `h2` on mount (every card after the first). */
  focusQuestion: boolean;
  /** Shared by the cards of one visit, so a "Text version" switch holds from card to card. */
  visit: Map<string, unknown>;
  onAnswer: (report: AnswerReport) => void;
  onNext: () => void;
}

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)] break-words";

export function ReviewCard({
  card,
  lesson,
  item,
  last,
  focusQuestion,
  visit,
  onAnswer,
  onNext,
}: ReviewCardProps) {
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const [answered, setAnswered] = useState(false);
  const meta = useLessonMeta(lesson.id);
  const scope = useMemo(() => metaScope(meta, []), [meta]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: focus moves once, when the card appears
  useEffect(() => {
    if (focusQuestion) heading.current?.focus({ preventScroll: true });
  }, []);

  return (
    <ClaimScopeContext.Provider value={scope}>
      <div data-review-card={card.cardId} className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <p data-review-context className="break-words text-ink-muted text-label">
            {`From “${lesson.title}”`}
          </p>
          <h2 id={headingId} ref={heading} tabIndex={-1} className={`${H2} focus:outline-none`}>
            {item.question}
          </h2>
        </div>
        <InteractionSlot
          interaction={{ id: INTERACTION_OF[card.itemType], props: { itemId: item.id } }}
          stepId={card.itemId}
          headingId={headingId}
          quiz={lesson.quiz}
          steps={lesson.steps}
          forceFallback={false}
          mode="review"
          visit={visit}
          onAnswer={(report) => {
            setAnswered(true);
            onAnswer(report);
          }}
          // A pitch card calls this after its check; a card whose activity failed to load calls it so
          // the learner is never stuck.
          onDone={() => setAnswered(true)}
        />
        {answered ? (
          <div>
            <Button variant="primary" onClick={onNext} className="w-full min-[480px]:w-auto">
              {last ? FINISH_FOR_TODAY : NEXT_CARD}
            </Button>
          </div>
        ) : null}
      </div>
    </ClaimScopeContext.Provider>
  );
}

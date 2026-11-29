// The optional study plan of the goals page (D-28): one sentence built from two fields, "When or
// where" and "I will", with a preview once both are set and an honest line on the evidence. The fields
// are one line from 768 px and stack below it. Nothing here is a deadline or a count; the plan is a
// sentence the learner writes for themselves. The caller owns the values and the saving.
import { SourceChip } from "../../content/mdx/SourceChip.tsx";
import { TextInput } from "../../ui/Field.tsx";
import { Select } from "../../ui/Select.tsx";
import {
  NOT_CHOSEN,
  PLAN_ACTION_LABEL,
  PLAN_HEADING,
  PLAN_HELPER,
  PLAN_WHEN_LABEL,
  PLAN_WHEN_MAX,
  PLAN_WILL_WORD,
  type PlanAction,
  planPreview,
} from "./copy.ts";
import { actionOf, NONE } from "./model.ts";

/** The two registry ids the helper line cites, in the order their chips are numbered. */
export const IF_THEN_SOURCES = [
  "src-gollwitzer-implementation-intentions-2006",
  "src-gawrilow-adhd-if-then-2011",
] as const;

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";

/** The empty choice first, so the learner can take the plan back out. */
const ACTION_OPTIONS = [
  { value: NONE, label: NOT_CHOSEN },
  ...(Object.keys(PLAN_ACTION_LABEL) as PlanAction[]).map((action) => ({
    value: action,
    label: PLAN_ACTION_LABEL[action],
  })),
];

export interface IfThenPlanProps {
  when: string;
  action: "" | PlanAction;
  /** True until the goals row is read. */
  disabled: boolean;
  onWhenChange: (when: string) => void;
  onWhenBlur: () => void;
  onActionChange: (action: "" | PlanAction) => void;
}

export function IfThenPlan({
  when,
  action,
  disabled,
  onWhenChange,
  onWhenBlur,
  onActionChange,
}: IfThenPlanProps) {
  const ready = action !== "" && when.trim() !== "";
  return (
    <section
      aria-labelledby="goals-plan"
      data-goals-section="plan"
      className="flex flex-col gap-4 border-control-border border-t pt-8"
    >
      <h2 id="goals-plan" className={H2}>
        {PLAN_HEADING}
      </h2>
      <div className="flex flex-col gap-4 min-[768px]:flex-row min-[768px]:items-end">
        <div data-plan-field="when" className="min-w-0 min-[768px]:flex-1">
          <TextInput
            label={PLAN_WHEN_LABEL}
            value={when}
            maxLength={PLAN_WHEN_MAX}
            disabled={disabled}
            onValueChange={onWhenChange}
            onBlur={onWhenBlur}
          />
        </div>
        <div data-plan-field="action" className="min-w-0 min-[768px]:w-72 min-[768px]:shrink-0">
          <Select
            label={PLAN_WILL_WORD}
            options={ACTION_OPTIONS}
            value={action === "" ? NONE : action}
            onValueChange={(next) => onActionChange(actionOf(next))}
            disabled={disabled}
          />
        </div>
      </div>
      <div role="status" aria-live="polite" data-plan-preview-slot="">
        {ready ? (
          <p data-plan-preview="" className="break-words text-body">
            {planPreview(when.trim(), action)}
          </p>
        ) : null}
      </div>
      <p className="max-w-prose text-ink-muted text-label">
        {PLAN_HELPER}
        {IF_THEN_SOURCES.map((id) => (
          <SourceChip key={id} cite={id} />
        ))}
      </p>
    </section>
  );
}

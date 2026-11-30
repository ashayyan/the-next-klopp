// "Why this matters to me" (D-28): a 4-row text area that stops at 280 characters and, from the 240th,
// says in a polite line how many are left. An empty field is stored as absent (see `goalsOf`). The
// caller owns the value and the saving.
import { useId } from "react";
import { INPUT_CLASS } from "../../ui/Field.tsx";
import { charactersLeft, WHY_COUNTER_FROM, WHY_HEADING, WHY_LABEL, WHY_MAX } from "./copy.ts";
import { whyLeft } from "./model.ts";

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";

export interface WhyFieldProps {
  value: string;
  /** True until the goals row is read. */
  disabled: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}

export function WhyField({ value, disabled, onChange, onBlur }: WhyFieldProps) {
  const whyId = useId();
  const counterId = useId();
  const left = whyLeft(value, WHY_COUNTER_FROM);
  return (
    <section
      aria-labelledby="goals-why"
      data-goals-section="why"
      className="flex flex-col gap-4 border-control-border border-t pt-8"
    >
      <h2 id="goals-why" className={H2}>
        {WHY_HEADING}
      </h2>
      <div className="flex flex-col items-start gap-1">
        <label htmlFor={whyId} className="font-semibold text-label text-ink">
          {WHY_LABEL}
        </label>
        <textarea
          id={whyId}
          data-goals-why=""
          rows={4}
          maxLength={WHY_MAX}
          value={value}
          disabled={disabled}
          aria-describedby={counterId}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
          className={`${INPUT_CLASS} resize-y py-2`}
        />
        <p
          id={counterId}
          role="status"
          aria-live="polite"
          data-goals-counter=""
          className="text-ink-muted text-label"
        >
          {left === null ? null : charactersLeft(left)}
        </p>
      </div>
    </section>
  );
}

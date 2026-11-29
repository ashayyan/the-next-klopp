// The lesson nav (05-UI-SPEC "Nav"): quiet Back (absent on the first screen), the screen count and
// the one primary CTA. Below 768 px and inside the 1440 reading column Back and the count share
// row 1 and the CTA fills row 2; from 768 to 1279 px it is one row with the CTA at the right.
import { Button } from "../../ui/Button.tsx";
import { screenCount } from "./stages.ts";

export interface StepNavProps {
  index: number;
  total: number;
  /** The CTA copy from ctaLabel. */
  label: string;
  /** False while the step's interaction is unanswered: one accent fill per screen. */
  showCta: boolean;
  onBack: () => void;
  onNext: () => void;
  className?: string;
}

export function StepNav({ index, total, label, showCta, onBack, onNext, className }: StepNavProps) {
  return (
    <nav
      aria-label="Lesson screens"
      data-step-nav
      className={`flex flex-col gap-2 md:flex-row md:items-center md:gap-4 xl:flex-col xl:items-stretch xl:gap-2${className ? ` ${className}` : ""}`}
    >
      <div className="flex items-center gap-2 md:contents xl:flex">
        {index > 0 ? (
          <Button variant="quiet" onClick={onBack}>
            Back
          </Button>
        ) : null}
        <p data-screen-count className="ml-auto text-label text-ink-muted md:ml-0 xl:ml-auto">
          {screenCount(index, total)}
        </p>
      </div>
      {showCta ? (
        <Button
          variant="primary"
          onClick={onNext}
          className="w-full md:ml-auto md:w-auto xl:ml-0 xl:w-full"
        >
          {label}
        </Button>
      ) : null}
    </nav>
  );
}

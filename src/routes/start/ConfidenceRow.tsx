// The confidence row of a placement question (D-18): "How sure are you?" and two quiet buttons of
// equal weight, so neither answer is nudged. Side by side from 480 px, stacked full width below.
// Tapping one commits the answer; there is no "Check answer". A failed save keeps the choice and
// shows the danger line under the row (UI-SPEC E6 error).
import { useId } from "react";
import { HALF_GUESSING, HOW_SURE, IM_SURE, SAVE_ERROR } from "../../placement/copy.ts";
import { Button } from "../../ui/Button.tsx";

export type Confidence = "sure" | "guess";

export interface ConfidenceRowProps {
  onPick: (confidence: Confidence) => void;
  /** An answer is being saved; the buttons wait. */
  busy?: boolean;
  /** The last save failed. */
  error?: boolean;
}

export function ConfidenceRow({ onPick, busy = false, error = false }: ConfidenceRowProps) {
  const labelId = useId();
  return (
    <div data-confidence-row="" className="flex flex-col gap-2">
      <p id={labelId} className="text-label">
        {HOW_SURE}
      </p>
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would add a border; the label above names the group */}
      <div
        role="group"
        aria-labelledby={labelId}
        className="grid max-w-md grid-cols-1 gap-2 min-[480px]:grid-cols-2"
      >
        <Button
          variant="quiet"
          data-confidence="sure"
          disabled={busy}
          onClick={() => onPick("sure")}
          className="w-full"
        >
          {IM_SURE}
        </Button>
        <Button
          variant="quiet"
          data-confidence="guess"
          disabled={busy}
          onClick={() => onPick("guess")}
          className="w-full"
        >
          {HALF_GUESSING}
        </Button>
      </div>
      {error ? (
        <p data-save-error="" role="status" className="text-danger text-label">
          {SAVE_ERROR}
        </p>
      ) : null}
    </div>
  );
}

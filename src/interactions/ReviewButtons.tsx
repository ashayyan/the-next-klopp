// The two buttons of a review card before the answer (06-UI-SPEC "Review" item 4): the primary check
// button and the quiet "Show the answer", in one row 8 px apart from 480 px and stacked full width
// below it. Shared by tap-pitch and arrange-shape and their text versions.
import { Button } from "../ui/Button.tsx";
import { SHOW_ANSWER } from "./reviewCopy.ts";

export function ReviewButtons({
  checkLabel,
  onCheck,
  onShow,
  describedBy,
}: {
  checkLabel: string;
  onCheck: () => void;
  onShow: () => void;
  describedBy?: string;
}) {
  return (
    <div data-review-actions="" className="flex flex-col gap-2 min-[480px]:flex-row">
      <Button
        variant="primary"
        onClick={onCheck}
        aria-describedby={describedBy}
        className="w-full min-[480px]:w-auto"
      >
        {checkLabel}
      </Button>
      <Button variant="quiet" onClick={onShow} className="w-full min-[480px]:w-auto">
        {SHOW_ANSWER}
      </Button>
    </div>
  );
}

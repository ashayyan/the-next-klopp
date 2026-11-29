// How a short session ends (06-UI-SPEC "Short session", item 4, D-37): one `h1`, one line, one
// primary. The copy is identical whichever way the session ended (the cards were done, or "That’s
// enough" was pressed), and the day counts in full: the end view stores the one `short-session`
// study unit, which sets `studyDays.lowEnergy`, even when no card was answered. Nothing here shows
// a time, a count of what is left or a comparison with a longer session.
import { type RefObject, useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import { elapsedMs, endSession, sessionRunner } from "../../progress/sessionRunner.ts";
import { recordStudyUnitNow } from "../../progress/studyDays.ts";
import { Button } from "../../ui/Button.tsx";
import { SHELL_H1 } from "../tracks/layout.tsx";

export const SESSION_DONE_HEADING = "Short session done";
export const SESSION_DONE_BODY = "That counts as a full day.";

export interface SessionEndProps {
  headingRef: RefObject<HTMLHeadingElement | null>;
}

export function SessionEnd({ headingRef }: SessionEndProps) {
  const navigate = useNavigate();
  const counted = useRef(false);

  // The unit is stored once per visit of this view (a ref survives the dev double-mount). A failed
  // store is dropped inside `recordStudyUnitNow`: the learner still sees the calm end.
  useEffect(() => {
    if (counted.current) return;
    counted.current = true;
    const { answered } = sessionRunner.getState();
    void recordStudyUnitNow("short-session", elapsedMs(), answered > 0 ? { count: answered } : {})
      .then(endSession)
      .catch(endSession);
  }, []);

  return (
    <div data-session-end="" className="flex flex-col gap-4">
      <h1 ref={headingRef} tabIndex={-1} className={SHELL_H1}>
        {SESSION_DONE_HEADING}
      </h1>
      <p className="max-w-[65ch] text-body">{SESSION_DONE_BODY}</p>
      <div className="mt-2">
        <Button
          variant="primary"
          className="h-auto w-full whitespace-normal py-2 text-center min-[480px]:w-auto"
          onClick={() => navigate("/")}
        >
          Back to home
        </Button>
      </div>
    </div>
  );
}

// `<Visual>` inside a `<Step>`: the pitch, chart or scene of the screen. Inside the lesson frame its
// children render through a portal into the frame's visual region, so they sit outside
// `[data-lesson-step]` and add nothing to the step's word count (the validator's `screen-words`
// and review:screens `step-words` count the same text). Before the region has mounted it renders
// nothing; outside a frame (MDX on its own) it renders in place.
import { type ReactNode, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { useLessonFrame } from "../runtime/context.ts";

export function Visual({ children }: { children?: ReactNode }) {
  const frame = useLessonFrame();
  const registerVisual = frame?.registerVisual;
  // Registered while mounted, so the frame lays the screen out as a visual screen, not text-only.
  useLayoutEffect(() => registerVisual?.(), [registerVisual]);

  const content = (
    <div data-visual className="flex min-w-0 flex-col gap-4">
      {children}
    </div>
  );
  if (!frame) return content;
  if (!frame.visualTarget) return null;
  return createPortal(content, frame.visualTarget);
}

// `app-replica` (D-12, RESEARCH Pattern 6): one practice copy of a real screen with the one live
// control a tour step names. `tap-short-session`: the quiet "Short session, about 4 min" button of
// the home copy works, and pressing it swaps the copy to the short-session start screen (done at
// that press). `open-confusion`: the real "I'm confused here" control of the bar copy works and
// opens a practice popover with the Phase 6 field and "Practice copy: this note is not saved."
// (done when it opens). `none`: nothing to do, done at once. Nothing here reads or writes the
// progress system (threat T-07-34), and the frame renders from props, so it never waits on storage.
//
// Already keyboard and screen-reader complete (one real button, a list of callouts), so the
// registry gives it no separate text version.
import { type ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { AppReplicaProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import {
  AppBarReplica,
  HomeReplica,
  type NoteArea,
  ShortSessionReplica,
  StaticReplica,
} from "./replicas.tsx";

/**
 * The practice popover's room in the copy: it renders into an area under the bar, and that area
 * takes the open popup's height (watched as it mounts, grows with the field and unmounts), so the
 * open popover never lies over the callouts or the lesson's Back and Continue row. With nothing
 * open the area is 0 px tall.
 */
/** The popover's gap under its trigger (`sideOffset` in ui/Popover.tsx). */
const POPUP_GAP = 8;

function useNoteArea(): NoteArea {
  const [container, setContainer] = useState<HTMLDivElement | null>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    if (!container) return;
    let popup: HTMLElement | null = null;
    // offsetHeight is the laid-out height, without the popup's opening scale; the popover sits
    // POPUP_GAP px under its trigger, so the area holds that gap too.
    const measure = () => setHeight(popup ? popup.offsetHeight + POPUP_GAP : 0);
    const sizer = new ResizeObserver(measure);
    const watch = () => {
      const next = container.querySelector<HTMLElement>('[role="dialog"]');
      if (next === popup) return;
      if (popup) sizer.unobserve(popup);
      popup = next;
      if (popup) sizer.observe(popup);
      measure();
    };
    const mounts = new MutationObserver(watch);
    mounts.observe(container, { childList: true, subtree: true });
    watch();
    return () => {
      mounts.disconnect();
      sizer.disconnect();
    };
  }, [container]);
  return { ref: setContainer, container, height };
}

export default function AppReplica({ props, onDone }: InteractionComponentProps<AppReplicaProps>) {
  const { frame, task } = props;
  const [swapped, setSwapped] = useState(false);
  const [opened, setOpened] = useState(false);
  const noteArea = useNoteArea();
  const done = task === "none" || (task === "tap-short-session" ? swapped : opened);

  // A layout effect, so the step CTA appears in the same commit as `data-done`.
  const called = useRef(false);
  useLayoutEffect(() => {
    if (!done || called.current) return;
    called.current = true;
    onDone();
  }, [done, onDone]);

  const onOpenChange = useCallback((open: boolean) => {
    if (open) setOpened(true);
  }, []);

  let copy: ReactNode;
  if (task === "tap-short-session") {
    copy = swapped ? (
      <ShortSessionReplica callouts={false} />
    ) : (
      <HomeReplica onShortSession={() => setSwapped(true)} />
    );
  } else if (task === "open-confusion") {
    copy = <AppBarReplica live onOpenChange={onOpenChange} noteArea={noteArea} />;
  } else {
    copy = <StaticReplica frame={frame} />;
  }

  return (
    <div
      data-app-replica=""
      data-frame={swapped ? "short-session" : frame}
      data-task={task}
      data-done={done ? "true" : undefined}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {copy}
    </div>
  );
}

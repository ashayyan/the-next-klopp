// The text version of `scene-playback` (05-UI-SPEC "Registered interactions"): the scene's events as
// a numbered list in words, "Mangala passes to Danilo, 0.0 s", each with "Show on the pitch", which
// moves the clock to that event and pauses it. The pitch sits above the list and shows the chosen
// moment; it has no playback bar and never moves by itself. Done when every event was shown.
import { useLayoutEffect, useRef, useState } from "react";
import { describeEvent, eventsInOrder, eventsInWindow } from "../../scene/playback/caption.ts";
import type { Scene, SceneEvent } from "../../scene/schema.ts";
import { Button } from "../../ui/Button.tsx";
import type { ScenePlaybackProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { PlaybackStage, SceneLoader, useSceneClock } from "./ScenePlayback.tsx";

export const SHOW_ON_PITCH = "Show on the pitch";

// The sentence and the order live in caption.ts, so the caption and this list use the same words.
export { describeEvent, eventsInOrder };

/** The list line of an event: "{description}, {t} s" with one decimal. */
export function eventLine(scene: Scene, event: SceneEvent): string {
  return `${describeEvent(scene, event)}, ${event.t.toFixed(1)} s`;
}

/** What the polite readout says after "Show on the pitch". */
export function showAnnouncement(scene: Scene, event: SceneEvent): string {
  return `Showing ${describeEvent(scene, event)} at ${event.t.toFixed(1)} seconds.`;
}

export interface SceneEventListProps {
  scene: Scene;
  /** The event shown on the pitch now, or null before the first press. */
  current: string | null;
  onShow: (event: SceneEvent) => void;
  /** The played part `[from, to]` in scene seconds: only the events inside it are listed (08-13). */
  window?: readonly [number, number];
}

/** The numbered list; the markers are the list's own, so the numbers are read as list positions. */
export function SceneEventList({ scene, current, onShow, window }: SceneEventListProps) {
  return (
    <ol
      data-scene-event-list=""
      aria-label="Events of the move"
      className="m-0 flex list-decimal flex-col gap-2 pl-8"
    >
      {eventsInWindow(scene, window).map((event) => {
        const line = eventLine(scene, event);
        return (
          <li key={event.id} data-event={event.id} aria-current={current === event.id || undefined}>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span
                className={`min-w-0 flex-1 text-body ${current === event.id ? "font-semibold" : ""}`}
              >
                {line}
              </span>
              <Button
                variant="quiet"
                data-show-event={event.id}
                aria-label={`${SHOW_ON_PITCH}: ${line}`}
                onClick={() => onShow(event)}
              >
                {SHOW_ON_PITCH}
              </Button>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function EventListReady({
  scene,
  window,
  onDone,
}: {
  scene: Scene;
  window?: readonly [number, number];
  onDone: () => void;
}) {
  // Stepped, and never played: the pitch only shows the moment the learner asked for.
  const store = useSceneClock(scene, "stepped", window);
  const [shown, setShown] = useState<ReadonlySet<string>>(() => new Set());
  const [current, setCurrent] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const called = useRef(false);
  const total = eventsInWindow(scene, window).length;
  const done = shown.size >= total;

  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (!done || called.current) return;
    called.current = true;
    onDone();
  }, [done, onDone]);

  function onShow(event: SceneEvent) {
    store.getState().seek(event.t);
    setCurrent(event.id);
    setShown((prev) => new Set(prev).add(event.id));
    setMessage(showAnnouncement(scene, event));
  }

  return (
    <div
      data-scene-playback="text"
      data-done={done ? "true" : undefined}
      className="flex w-full flex-col gap-4"
    >
      <PlaybackStage scene={scene} store={store} />
      <SceneEventList scene={scene} current={current} onShow={onShow} window={window} />
      <p data-interaction-readout aria-live="polite" className="sr-only">
        {message}
      </p>
    </div>
  );
}

export default function SceneEventListScreen({
  props,
  onDone,
}: InteractionComponentProps<ScenePlaybackProps>) {
  return (
    <SceneLoader sceneRef={props.scene} onUnavailable={onDone}>
      {(scene) => <EventListReady scene={scene} window={props.window} onDone={onDone} />}
    </SceneLoader>
  );
}

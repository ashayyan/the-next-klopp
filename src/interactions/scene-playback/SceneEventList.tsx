// The text version of `scene-playback` (05-UI-SPEC "Registered interactions"): the scene's events as
// a numbered list in words, "Mangala passes to Danilo, 0.0 s", each with "Show on the pitch", which
// moves the clock to that event and pauses it. The pitch sits above the list and shows the chosen
// moment; it has no playback bar and never moves by itself. Done when every event was shown.
import { useLayoutEffect, useRef, useState } from "react";
import type { Scene, SceneEvent } from "../../scene/schema.ts";
import { Button } from "../../ui/Button.tsx";
import type { ScenePlaybackProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { PlaybackStage, SceneLoader, useSceneClock } from "./ScenePlayback.tsx";

export const SHOW_ON_PITCH = "Show on the pitch";

function nameOf(scene: Scene, id: string | undefined): string {
  if (id === undefined) return "";
  const entity = scene.entities.find((e) => e.id === id);
  return entity?.name ?? entity?.label ?? id;
}

/** "Mangala passes to Danilo": who did what, in words. */
export function describeEvent(scene: Scene, event: SceneEvent): string {
  const team = scene.teams.find((t) => t.id === event.team)?.name ?? event.team;
  const who = event.player !== undefined ? nameOf(scene, event.player) : team;
  switch (event.type) {
    case "pass":
      return event.receiver !== undefined
        ? `${who} passes to ${nameOf(scene, event.receiver)}`
        : `${who} passes`;
    case "carry":
      return `${who} carries the ball`;
    case "run":
      return `${who} makes a run`;
    case "shot":
      return event.goal ? `${who} shoots and scores` : `${who} shoots`;
    case "pressure":
      return event.target !== undefined
        ? `${who} presses ${nameOf(scene, event.target)}`
        : `${who} presses`;
  }
}

/** The list line of an event: "{description}, {t} s" with one decimal. */
export function eventLine(scene: Scene, event: SceneEvent): string {
  return `${describeEvent(scene, event)}, ${event.t.toFixed(1)} s`;
}

/** The events in the order they happen (the sort is stable for equal times). */
export function eventsInOrder(scene: Scene): SceneEvent[] {
  return [...scene.events].sort((a, b) => a.t - b.t);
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
}

/** The numbered list; the markers are the list's own, so the numbers are read as list positions. */
export function SceneEventList({ scene, current, onShow }: SceneEventListProps) {
  return (
    <ol
      data-scene-event-list=""
      aria-label="Events of the move"
      className="m-0 flex list-decimal flex-col gap-2 pl-8"
    >
      {eventsInOrder(scene).map((event) => {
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

function EventListReady({ scene, onDone }: { scene: Scene; onDone: () => void }) {
  // Stepped, and never played: the pitch only shows the moment the learner asked for.
  const store = useSceneClock(scene, "stepped");
  const [shown, setShown] = useState<ReadonlySet<string>>(() => new Set());
  const [current, setCurrent] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const called = useRef(false);
  const total = scene.events.length;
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
      <SceneEventList scene={scene} current={current} onShow={onShow} />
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
      {(scene) => <EventListReady scene={scene} onDone={onDone} />}
    </SceneLoader>
  );
}

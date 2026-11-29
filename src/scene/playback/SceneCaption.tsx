// The caption line under a moving visual and its playback bar (D-43, ADR 0012 rules 1 and 3). The
// visible line is a function of the scene time alone, selected as an integer event index, so it
// changes only when an event passes and never per frame. A separate visually hidden polite region
// speaks it, but only after a discrete move: Step forward or back, a scrub that has settled, Pause
// or the end. While the clock plays the region is silent (WCAG 4.1.3: no live-region spam).
import { useEffect, useState } from "react";
import { useStore } from "zustand";
import type { StoreApi } from "zustand/vanilla";
import type { ScenePhase } from "../../schemas/lesson.ts";
import type { Scene } from "../schema.ts";
import { captionText, eventIndexAt } from "./caption.ts";
import type { PlaybackState } from "./store.ts";

/** A scrub reports every step of the thumb; the region speaks once the thumb has rested this long. */
export const SPEAK_AFTER_MS = 300;

export interface SceneCaptionProps {
  store: StoreApi<PlaybackState>;
  scene: Scene;
  phases?: readonly ScenePhase[];
}

/** Holds back the live text until the learner has stopped moving the clock; never while playing. */
function CaptionLive({ store, scene, phases }: SceneCaptionProps) {
  const [spoken, setSpoken] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastIndex = eventIndexAt(scene, store.getState().t);
    const cancel = () => {
      if (timer !== undefined) clearTimeout(timer);
      timer = undefined;
    };
    const unsubscribe = store.subscribe((state, previous) => {
      if (state.playing) {
        cancel();
        return;
      }
      const index = eventIndexAt(scene, state.t);
      // A pause or the end speaks; a step or scrub speaks only when it landed on another event.
      const discrete = previous.playing || index !== lastIndex;
      lastIndex = index;
      if (!discrete) return;
      cancel();
      timer = setTimeout(() => {
        timer = undefined;
        setSpoken(captionText(scene, index, phases));
      }, SPEAK_AFTER_MS);
    });
    return () => {
      cancel();
      unsubscribe();
    };
  }, [store, scene, phases]);
  return (
    <p data-caption-live="" aria-live="polite" className="sr-only">
      {spoken}
    </p>
  );
}

const CAPTION_CLASS = "m-0 max-w-[65ch] text-ink text-label";

/**
 * A caption line that is not tied to a playing clock: a paused context scene or the gap line of a
 * checked pitch answer. It has no live region of its own, because the feedback panel already speaks
 * those words. Renders nothing for `null`.
 */
export function CaptionLine({ text }: { text: string | null }) {
  if (text === null) return null;
  return (
    <p data-caption="" className={CAPTION_CLASS}>
      {text}
    </p>
  );
}

export function SceneCaption({ store, scene, phases }: SceneCaptionProps) {
  // An integer: React re-renders this only when an event passes.
  const index = useStore(store, (s) => eventIndexAt(scene, s.t));
  return (
    <>
      <p
        data-caption=""
        data-caption-index={index}
        // Room for the two lines of 375 px, one line from 768 px up, so the legend does not jump.
        className={`${CAPTION_CLASS} min-h-[2lh] md:min-h-[1lh]`}
      >
        {captionText(scene, index, phases)}
      </p>
      <CaptionLive store={store} scene={scene} phases={phases} />
    </>
  );
}

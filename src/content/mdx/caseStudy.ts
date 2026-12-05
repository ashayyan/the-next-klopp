// The case-study step's shared clock (08.1-14, ADR 0039): one scene time the Beats write — the
// "Show this on the pitch" button directly, the scroll scrub through `beatTimeAt` — and the
// step's `<Visual>` reads. Dependency-free on purpose: this module reaches every lesson route
// through components.tsx, so the clock is a hand-rolled subscribe/ref, never a motion value —
// motion enters only in the lazy BeatScrub (08.1-01, R1). The scroll write frequency never
// reaches React state here; the figure's own small subscriber re-renders the still.
import { createContext, type RefObject, useContext } from "react";

export interface CaseStudyClock {
  /** The current scene time in seconds, or `null` before the first scroll or button press. */
  readonly t: number | null;
  /** Set the scene time and tell the subscribers; the same time twice tells no one. */
  set(t: number): void;
  /** Hear every new time; returns the unsubscribe. */
  subscribe(fn: (t: number) => void): () => void;
}

export interface CaseStudyValue {
  clock: CaseStudyClock;
  /** A Beat registers its time while mounted; returns the unregister. */
  registerBeat: (t: number) => () => void;
  /** The registered beat times in registration order, ascending for a well-formed step. */
  times: () => readonly number[];
  /** The step's text region the scrub measures its scroll progress over (the ref object itself, stable). */
  target: RefObject<HTMLElement | null>;
}

export function makeCaseStudyClock(): CaseStudyClock {
  let current: number | null = null;
  const listeners = new Set<(t: number) => void>();
  return {
    get t() {
      return current;
    },
    set(t) {
      if (t === current) return;
      current = t;
      for (const fn of listeners) fn(t);
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}

export const CaseStudyContext = createContext<CaseStudyValue | null>(null);

/** The case-study step around this component, or `null` in any other template or outside a frame. */
export function useCaseStudy(): CaseStudyValue | null {
  return useContext(CaseStudyContext);
}

// Autosave for the goals page (07-14, D-29). A text change saves after 600 ms of quiet or on blur,
// whichever comes first, once; a choice saves at once. The confirmation shows on the first successful
// save of a visit only, and a failed save reports an error and keeps what the learner typed. The
// scheduler is pure and takes its clock as an argument, so it is tested with a fake one. Saves never
// overlap: each runs after the one before it, and every run reads the latest value through `save`.
import { useEffect, useMemo, useRef } from "react";

/** The two clock functions the scheduler needs (the browser's `setTimeout` and `clearTimeout`). */
export interface Clock {
  set: (run: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
}

export const IDLE_MS = 600;

const BROWSER_CLOCK: Clock = {
  set: (run, ms) => setTimeout(run, ms),
  clear: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export interface AutosaveOptions {
  /** Stores the latest value; resolves true when it was stored. Never needs to throw. */
  save: () => Promise<boolean>;
  /** Called after every successful save with `first` true on the first one of the visit. */
  onSaved?: (first: boolean) => void;
  /** Called after a failed save. */
  onError?: () => void;
  idleMs?: number;
  clock?: Clock;
}

export interface Autosave {
  /** A text change: save after `idleMs` of quiet. Another change restarts the wait. */
  type: () => void;
  /** A blur or a leave: save now if a text change is waiting. */
  flush: () => void;
  /** A choice: save now. */
  now: () => void;
  /** Stop a waiting save without saving. */
  cancel: () => void;
  /** True while a text change waits for its quiet time. */
  pending: () => boolean;
  /** Resolves when every save started so far has finished. */
  settled: () => Promise<void>;
}

export function createAutosave(options: AutosaveOptions): Autosave {
  const clock = options.clock ?? BROWSER_CLOCK;
  const idleMs = options.idleMs ?? IDLE_MS;
  let timer: unknown = null;
  let waiting = false;
  let reported = false;
  let chain: Promise<void> = Promise.resolve();

  const run = (): void => {
    chain = chain.then(async () => {
      let ok = false;
      try {
        ok = await options.save();
      } catch {
        ok = false;
      }
      if (!ok) {
        options.onError?.();
        return;
      }
      const first = !reported;
      reported = true;
      options.onSaved?.(first);
    });
  };

  const cancel = (): void => {
    if (timer !== null) clock.clear(timer);
    timer = null;
    waiting = false;
  };

  return {
    type() {
      if (timer !== null) clock.clear(timer);
      waiting = true;
      timer = clock.set(() => {
        timer = null;
        waiting = false;
        run();
      }, idleMs);
    },
    flush() {
      if (!waiting) return;
      cancel();
      run();
    },
    now() {
      cancel();
      run();
    },
    cancel,
    pending: () => waiting,
    settled: () => chain,
  };
}

/**
 * The hook the page uses. `save` and the callbacks are read through refs, so the scheduler is built
 * once and always saves the latest value. A waiting save is flushed when the page closes, so typed text
 * is not lost by leaving within 600 ms.
 */
export function useAutosave(options: Omit<AutosaveOptions, "clock">): Autosave {
  const latest = useRef(options);
  latest.current = options;
  const autosave = useMemo(
    () =>
      createAutosave({
        save: () => latest.current.save(),
        onSaved: (first) => latest.current.onSaved?.(first),
        onError: () => latest.current.onError?.(),
        idleMs: options.idleMs,
      }),
    [options.idleMs],
  );
  useEffect(() => () => autosave.flush(), [autosave]);
  return autosave;
}

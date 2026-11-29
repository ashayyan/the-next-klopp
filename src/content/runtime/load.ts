// The lesson's MDX chunk as a discriminated union (05-UI-SPEC "Loading and errors in the lesson").
// The lesson id, title, rail and breadcrumb come from the eager manifest and render at once; only
// the step region waits for the chunk. React's `use` suspends until the chunk settles, so the
// Suspense fallback stands for "loading" and `useLessonContent` returns the settled state: the
// content, or an error (a chunk that failed after a deploy). The injectable `load` promise lets a
// test fail or stall the import. The error message is kept for logs only; the UI shows fixed copy.
import type { MDXContent } from "mdx/types";
import { use } from "react";

export type LessonModule = { default: MDXContent };

export type LessonLoad =
  | { status: "loading" }
  | { status: "ready"; Content: MDXContent }
  | { status: "error"; message: string };

export type SettledLessonLoad = Exclude<LessonLoad, { status: "loading" }>;

const settling = new WeakMap<Promise<LessonModule>, Promise<SettledLessonLoad>>();
const settled = new WeakMap<Promise<LessonModule>, SettledLessonLoad>();

/** Turns the chunk promise into a state; it never rejects. One state per promise, cached. */
export function settleLessonLoad(load: Promise<LessonModule>): Promise<SettledLessonLoad> {
  let pending = settling.get(load);
  if (!pending) {
    pending = load.then(
      (module): SettledLessonLoad => ({ status: "ready", Content: module.default }),
      (error: unknown): SettledLessonLoad => ({
        status: "error",
        message: error instanceof Error ? error.message : String(error),
      }),
    );
    pending.then((state) => settled.set(load, state));
    settling.set(load, pending);
  }
  return pending;
}

/** The state right now, without waiting or suspending: `loading` until the chunk has settled. */
export function peekLessonLoad(load: Promise<LessonModule>): LessonLoad {
  settleLessonLoad(load);
  return settled.get(load) ?? { status: "loading" };
}

/**
 * The settled state of a lesson chunk. Suspends while the chunk loads (render it under `Suspense`
 * with the loading line as fallback), and returns `error` instead of throwing when it fails.
 */
export function useLessonContent(load: Promise<LessonModule>): SettledLessonLoad {
  return settled.get(load) ?? use(settleLessonLoad(load));
}

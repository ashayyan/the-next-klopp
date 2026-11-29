// Time to answer (D-41): a duration from the first render of an interaction to its check, so it reads
// a monotonic timer and never a date. Progress dates come only from clock.ts.
import { useState } from "react";

/** A function returning the milliseconds since this interaction first rendered. */
export function useAnswerTimer(): () => number {
  const [startedAt] = useState(() => performance.now());
  return () => Math.max(0, Math.round(performance.now() - startedAt));
}

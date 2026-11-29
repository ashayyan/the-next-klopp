// The short session while it runs (06-16, D-06): the card ids it holds, which card is on screen and
// how many were answered. Ephemeral on purpose: nothing here is saved. The only things a session
// stores are the review answers themselves (recordReview) and the one `short-session` study unit
// that the end view writes. A vanilla store with one singleton, like the feedback context: the page
// has one session at a time.
import { createStore } from "zustand/vanilla";

export interface SessionRunnerState {
  /** The card ids of this session, in the order shown. Empty for a lesson session. */
  ids: string[];
  /** The card on screen (0-based); `ids.length` means every card is done. */
  index: number;
  /** Cards answered so far. */
  answered: number;
  /** `performance.now()` when the session began, or null before it begins. */
  startedAt: number | null;
}

const EMPTY: SessionRunnerState = { ids: [], index: 0, answered: 0, startedAt: null };

export const sessionRunner = createStore<SessionRunnerState>(() => ({ ...EMPTY }));

/** Begin a session over `ids` (empty for a lesson session). Replaces any session left behind. */
export function startSession(ids: readonly string[]): void {
  sessionRunner.setState({
    ids: [...ids],
    index: 0,
    answered: 0,
    startedAt: performance.now(),
  });
}

/** One card was answered. */
export function markAnswered(): void {
  sessionRunner.setState((s) => ({ answered: s.answered + 1 }));
}

/** Move to the next card. */
export function nextCard(): void {
  sessionRunner.setState((s) => ({ index: Math.min(s.index + 1, s.ids.length) }));
}

/** Milliseconds since the session began, or 0 when none began. */
export function elapsedMs(): number {
  const { startedAt } = sessionRunner.getState();
  return startedAt === null ? 0 : Math.max(0, performance.now() - startedAt);
}

/** The session is over: forget it. */
export function endSession(): void {
  sessionRunner.setState({ ...EMPTY });
}

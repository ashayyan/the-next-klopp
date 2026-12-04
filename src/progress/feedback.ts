// Saving an "I'm confused here" note (06-04, LRN-06, D-21, D-22). The note and its exact location
// are written to the learner's own Dexie `feedback` table first; only then is the same record sent,
// best effort, to the local dev or preview server, which appends it to feedback/<YYYY-MM>.jsonl for
// the build agents. A Dexie failure rejects to the caller (the popover shows its danger line); a
// failed or absent POST is silent and switches posting off for the rest of the page session, so the
// Vercel build (which has no endpoint) tries once at most. Nothing leaves this computer's own server
// and the record holds only the D-22 fields, never a name, account or email (T-06-24).
import { APP_VERSION } from "../app-version.ts";
import { readStoredTheme } from "../ui/theme.ts";
import { now } from "./clock.ts";
import { getFeedbackContext } from "./feedbackContext.ts";
import { type FeedbackRow, feedbackRowSchema } from "./schema.ts";
import { getSetting } from "./settings.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

export const FEEDBACK_ENDPOINT = "/__tnk/feedback";
export const MAX_NOTE_CHARACTERS = 1000;

let posting = true;

function viewportWidth(): number {
  const width = (globalThis as { innerWidth?: unknown }).innerWidth;
  return typeof width === "number" && Number.isFinite(width) ? Math.max(0, Math.round(width)) : 0;
}

function routeNow(context: string): string {
  const path = context || globalThis.location?.pathname || "/";
  return path.slice(0, 200);
}

/** Send the saved record to this computer's own server; every outcome is ignored. */
function post(record: FeedbackRow): void {
  if (!posting) return;
  try {
    void fetch(FEEDBACK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(record),
    })
      .then((response) => {
        // Only the server's 204 counts: Vercel's single-page rewrite may answer 200 with the app.
        if (response.status !== 204) posting = false;
      })
      .catch(() => {
        posting = false;
      });
  } catch {
    posting = false;
  }
}

/** Build the D-22 record for the screen the learner is on. */
export async function buildFeedback(note: string, store?: ProgressStore): Promise<FeedbackRow> {
  const context = getFeedbackContext();
  const sceneT = context.getSceneT?.();
  const focus = context.focus ?? (await getSetting("focus", store));
  return feedbackRowSchema.parse({
    createdAt: now().toISOString(),
    route: routeNow(context.route),
    ...(context.lessonId === undefined ? {} : { lessonId: context.lessonId }),
    ...(context.lessonVersion === undefined ? {} : { lessonVersion: context.lessonVersion }),
    ...(context.stepId === undefined ? {} : { stepId: context.stepId }),
    ...(context.stage === undefined ? {} : { stage: context.stage }),
    ...(context.interactionId === undefined ? {} : { interactionId: context.interactionId }),
    ...(typeof sceneT === "number" && Number.isFinite(sceneT) && sceneT >= 0
      ? { sceneT: Math.round(sceneT * 1000) / 1000 }
      : {}),
    focus,
    theme: readStoredTheme(),
    viewportWidth: viewportWidth(),
    appVersion: APP_VERSION,
    note: note.slice(0, MAX_NOTE_CHARACTERS),
  });
}

/**
 * Save a note: Dexie first, awaited (a failure rejects), then the best-effort POST that the caller
 * never waits for. `store` is for tests; the app uses the page store.
 */
export async function saveFeedback(note: string, store?: ProgressStore): Promise<void> {
  const record = await buildFeedback(note, store);
  const target = store ?? (await getProgressStore());
  const id = await target.feedback.add(record);
  post({ ...record, id });
}

/** Where a note saved away from its lesson page is about (Libero's log_confusion, BUD-03). */
export interface FeedbackPlace {
  route: string;
  lessonId: string;
  stepId?: string | undefined;
}

/**
 * Save a note about a lesson step from outside that step's screen (the companion panel, after the
 * learner's tap): the same record and the same two writes as `saveFeedback`, with the place given
 * instead of read from the screen.
 */
export async function saveFeedbackAt(
  note: string,
  place: FeedbackPlace,
  store?: ProgressStore,
): Promise<void> {
  const target = store ?? (await getProgressStore());
  const focus = await getSetting("focus", target);
  const record = feedbackRowSchema.parse({
    createdAt: now().toISOString(),
    route: place.route.slice(0, 200),
    lessonId: place.lessonId,
    ...(place.stepId === undefined ? {} : { stepId: place.stepId }),
    focus,
    theme: readStoredTheme(),
    viewportWidth: viewportWidth(),
    appVersion: APP_VERSION,
    note: note.slice(0, MAX_NOTE_CHARACTERS),
  });
  const id = await target.feedback.add(record);
  post({ ...record, id });
}

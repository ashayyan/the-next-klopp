// The entry point of the "I'm confused here" save for the shell (06-04). The save path pulls in the
// local database and the row schemas, which the shell pages do not otherwise load, so it is fetched
// on the first press of "Save note" and not before (ADR 0013, 220 KB gzip shell budget). A chunk that
// cannot be fetched rejects, which the popover shows as its "couldn't be saved" line.

/** Save a note through `src/progress/feedback.ts`, loaded on first use. */
export async function saveFeedbackLazy(note: string): Promise<void> {
  const { saveFeedback } = await import("./feedback.ts");
  await saveFeedback(note);
}

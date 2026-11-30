// The loader's side of the quick-check offer (D-22): reads the stored placement row and the build's
// questions and asks the pure selector. Loaded with `import()` only when the learner has placement
// answers, so a lesson route without placement pays nothing for it (07-RESEARCH Pattern 9).
import { ITEMS } from "./content.ts";
import { type QuickCheckLesson, quickCheckOffer } from "./quickCheck.ts";
import { conceptStates } from "./state.ts";
import { readPlacement } from "./store.ts";

/** The lock-in screen id to offer for a lesson not yet started, or null. Never throws. */
export async function quickCheckStepFor(lesson: QuickCheckLesson): Promise<string | null> {
  try {
    const views = conceptStates(await readPlacement(), ITEMS);
    return quickCheckOffer(lesson, (concept) => views[concept]?.state ?? "new", false);
  } catch {
    return null;
  }
}

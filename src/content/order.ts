// The study order helper (05-CONTEXT "study order"): the lesson that follows another one. Pure, so
// the lesson-complete view and home's next action (05-10) share it with no build module.

/**
 * The next included, non-fixture lesson after `currentId` in `order`, or `null` when the lesson is
 * last, is not in the order, or only fixtures and missing ids follow it.
 */
export function nextInStudyOrder<L extends { id: string; fixture: boolean }>(
  currentId: string,
  order: readonly string[],
  lessons: readonly L[],
): L | null {
  const at = order.indexOf(currentId);
  if (at === -1) return null;
  const byId = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  for (const id of order.slice(at + 1)) {
    const lesson = byId.get(id);
    if (lesson && !lesson.fixture) return lesson;
  }
  return null;
}

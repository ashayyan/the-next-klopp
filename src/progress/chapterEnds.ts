// Which chapter wrap-ups the learner finished, in the `chapterEnds` settings row (08-05, D-23): one
// instant per chapter id. A read parses the stored row and gives the empty map on anything missing,
// invalid or unreadable; a write validates first. Neither call throws: a refused write returns false
// and the caller shows its own error line. No FSRS card and no review log is ever written here, so a
// wrap-up never adds to the review queue.
import { type ChapterEndsValue, chapterEndsValueSchema } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";

/** Chapter id to the instant its wrap-up was finished; empty for a learner who has finished none. */
export type ChapterEndsDone = ChapterEndsValue["done"];

/** The stored map; empty for a missing or damaged row. Throws when the store cannot be read. */
async function readStored(target: ProgressStore): Promise<ChapterEndsDone> {
  const row = await target.settings.get("chapterEnds");
  if (row?.key === "chapterEnds") {
    const parsed = chapterEndsValueSchema.safeParse(row.value);
    if (parsed.success) return { ...parsed.data.done };
  }
  return {};
}

/** The finished wrap-ups (chapter id to instant), or an empty map. `db` is for tests; the app uses the page store. */
export async function readChapterEnds(db?: ProgressStore): Promise<ChapterEndsDone> {
  try {
    return await readStored(db ?? (await getProgressStore()));
  } catch {
    // An unreadable store is the empty map, never an error on a page.
    return {};
  }
}

/**
 * Remember that the wrap-up of `chapterId` was finished at `at` (an ISO instant). A chapter already
 * remembered keeps its first instant, so finishing a wrap-up again changes nothing. Resolves true when
 * the chapter is stored, false when the value is refused or the write fails.
 */
export async function markChapterEnd(
  chapterId: string,
  at: string,
  db?: ProgressStore,
): Promise<boolean> {
  try {
    const target = db ?? (await getProgressStore());
    // An unreadable store refuses the write, so a fresh map never replaces a row that cannot be seen.
    const done = await readStored(target);
    const next = { version: 1, done: { ...done, [chapterId]: done[chapterId] ?? at } };
    const parsed = chapterEndsValueSchema.safeParse(next);
    if (!parsed.success) return false;
    await target.settings.put({ key: "chapterEnds", value: parsed.data });
    return true;
  } catch {
    return false;
  }
}

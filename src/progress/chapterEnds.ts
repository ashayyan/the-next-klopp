// Which chapter wrap-ups the learner finished, in the `chapterEnds` settings row (08-05, D-23): one
// instant per chapter id. A read parses the stored row and gives the empty map on anything missing,
// invalid or unreadable; a write validates first. Neither call throws: a refused write returns false
// and the caller shows its own error line. No FSRS card and no review log is ever written here, so a
// wrap-up never adds to the review queue. `finishChapterEnd` stores the chapter and counts its one
// `chapter-end` study unit in a single transaction (WR-03), so the two never disagree.
import { type ChapterEndsValue, chapterEndsValueSchema } from "./schema.ts";
import { getProgressStore, type ProgressStore } from "./store.ts";
import { recordStudyUnit } from "./studyDays.ts";

/** Chapter id to the instant its wrap-up was finished; empty for a learner who has finished none. */
export type ChapterEndsDone = ChapterEndsValue["done"];

/** The map in a stored row; empty for a missing or damaged row. */
function mapOf(row: { key: string; value: unknown } | undefined): ChapterEndsDone {
  if (row?.key === "chapterEnds") {
    const parsed = chapterEndsValueSchema.safeParse(row.value);
    if (parsed.success) return { ...parsed.data.done };
  }
  return {};
}

/** The stored map; empty for a missing or damaged row. Throws when the store cannot be read. */
async function readStored(target: ProgressStore): Promise<ChapterEndsDone> {
  return mapOf(await target.settings.get("chapterEnds"));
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
 * The value to store once `chapterId` is finished at `at` (the first instant wins), or null when the
 * value is refused. Pure, so a caller inside a transaction can use it between two awaited store calls.
 */
function withEnd(done: ChapterEndsDone, chapterId: string, at: string): ChapterEndsValue | null {
  const next = { version: 1, done: { ...done, [chapterId]: done[chapterId] ?? at } };
  const parsed = chapterEndsValueSchema.safeParse(next);
  return parsed.success ? parsed.data : null;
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
    // One transaction, so the read and the put cannot interleave with another finish (WR-03).
    return await target.transaction(async (tx) => {
      // An unreadable store refuses the write, so a fresh map never replaces a row that cannot be seen.
      const value = withEnd(mapOf(await tx.settings.get("chapterEnds")), chapterId, at);
      if (!value) return false;
      await tx.settings.put({ key: "chapterEnds", value });
      return true;
    });
  } catch {
    return false;
  }
}

/**
 * Finish a wrap-up: remember the chapter and count one `chapter-end` study unit for the day, in ONE
 * transaction, so either both are written or neither (WR-03). Resolves true when both are stored,
 * false when the value is refused or any write fails, in which case nothing is counted.
 */
export async function finishChapterEnd(
  chapterId: string,
  at: Date,
  ms: number,
  db?: ProgressStore,
): Promise<boolean> {
  try {
    const target = db ?? (await getProgressStore());
    return await target.transaction(async (tx) => {
      // Direct awaits on the transaction's own tables only: Dexie ends a transaction that a nested
      // async helper awaited in the middle. The unit write is last.
      const value = withEnd(
        mapOf(await tx.settings.get("chapterEnds")),
        chapterId,
        at.toISOString(),
      );
      if (!value) return false;
      await tx.settings.put({ key: "chapterEnds", value });
      await recordStudyUnit("chapter-end", ms, tx);
      return true;
    });
  } catch {
    return false;
  }
}

// Typed access to a track's chapters (08-10, D-02, ADR 0022). The shell holds only one lazy loader
// per track that has a chapters file; the chapter titles and their included lessons are in
// `virtual:tnk-chapters/<track>`, which only the part page imports. A chapter missing here was left
// out of the build on purpose (no lesson of it ships yet, and it is not the first such chapter).
import { type ChapterEntry, type ChaptersModule, chapterModules } from "virtual:tnk-lessons";

export type { ChapterEntry, ChaptersModule };

/** The result of reading a track's chapters: the module, or a failed import (a chunk that did not load). */
export type ChaptersLoad = { kind: "loaded"; chapters: ChaptersModule } | { kind: "failed" };

/**
 * The chapters of a track, from their lazy chunk. `null` when the track has no chapters file (its
 * plain lesson list stays as it was); `{ kind: "failed" }` when the chunk does not load. Never throws.
 * The id comes from the address bar and is only looked up in the build's own table.
 */
export async function loadChapters(trackId: string | undefined): Promise<ChaptersLoad | null> {
  if (trackId === undefined || !Object.hasOwn(chapterModules, trackId)) return null;
  const load = chapterModules[trackId];
  if (!load) return null;
  try {
    return { kind: "loaded", chapters: (await load()).default };
  } catch {
    return { kind: "failed" };
  }
}

// How many chapters of the build are ahead of the learner (FEED-02): the chapters whose wrap-up the
// learner has not finished, and the one line the What's new page shows for that count. The words are
// about what is ready to study, never about what was missed (UI-SPEC "Copywriting Contract", D-40).

/** How many of the build's chapter ids have no finished wrap-up in `done` (chapter id to instant). */
export function chaptersAhead(
  chapterIds: readonly string[],
  done: Readonly<Record<string, string>>,
): number {
  return chapterIds.filter((id) => done[id] === undefined).length;
}

/** The line for a count; null until the learner's progress has been read. */
export function aheadLine(ahead: number | null): string | null {
  if (ahead === null) return null;
  if (ahead === 0) return "You have finished every chapter in this build.";
  return `${ahead} ${ahead === 1 ? "chapter is" : "chapters are"} ready for you in this build.`;
}

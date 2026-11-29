// Registry ids the Start Here intro cites outside the placement items themselves. One module so the
// build (scripts/lib/content/start.ts, which puts them in the `virtual:tnk-start` sources slice) and
// the copy (src/placement/copy.ts, which shows the chip) name the same id. Plain strings only: no
// import, so Node and the browser both read it.

/** The pretesting effect: a guess before feedback helps learning (RESEARCH placement decision 4). */
export const GUESS_SOURCE_ID = "src-richland-pretesting-2009";

/** The goals page's study-plan helper cites these two (07-14): implementation intentions in general, then in ADHD. */
export const GOALS_SOURCE_IDS = [
  "src-gollwitzer-implementation-intentions-2006",
  "src-gawrilow-adhd-if-then-2011",
] as const;

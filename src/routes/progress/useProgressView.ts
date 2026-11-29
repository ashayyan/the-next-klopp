// The progress view a page shows: the route loader's snapshot at first and, when the store is
// Dexie-backed, a live query over the same read (D-01), so the figures follow an import or a lesson
// finished in another tab. The memory store (no IndexedDB) has nothing to observe and keeps the
// loader's data, which the page refreshes after its own changes.
import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { type ProgressView, readProgressView } from "../../progress/progressView.ts";
import { dexieDbOf, getProgressStore, type ProgressStore } from "../../progress/store.ts";

export function useProgressView(initial: ProgressView): ProgressView {
  const [store, setStore] = useState<ProgressStore | null>(null);
  useEffect(() => {
    let alive = true;
    void getProgressStore().then((opened) => {
      if (alive) setStore(opened);
    });
    return () => {
      alive = false;
    };
  }, []);
  const live = useLiveQuery(
    () => (store && dexieDbOf(store) ? readProgressView(store) : undefined),
    [store],
  );
  return live ?? initial;
}

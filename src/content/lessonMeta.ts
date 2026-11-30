// One lesson's meta, loaded lazily (08-01, ADR 0026): its step headings, the sources of each screen,
// its glossary terms and its concept summary live in `virtual:tnk-lesson-meta/<id>`, its own small
// chunk, never in the shell. The route
// that needs a lesson's meta awaits `loadLessonMeta` in its loader, so the page renders it on the first
// paint; a component that only might need one (a stage card naming another lesson's screen) reads the
// cache through `useLessonMeta`.

import { type LessonMeta, metas } from "virtual:tnk-lessons";
import { useEffect, useState } from "react";

export type { LessonMeta };

const loaded = new Map<string, LessonMeta>();
const pending = new Map<string, Promise<LessonMeta | null>>();

/**
 * The first-concept summaries of every lesson whose meta has loaded, keyed by concept id; filled as
 * metas arrive (`conceptSummaries` in lessons.ts is this record).
 */
export const loadedConceptSummaries: Record<string, string> = {};

/** The meta of a lesson whose chunk has already loaded, else `undefined`. Never loads anything. */
export function lessonMetaNow(id: string): LessonMeta | undefined {
  return loaded.get(id);
}

/**
 * The meta of one included lesson, one chunk and one promise per id. Never throws: an id this build
 * does not have resolves `null`, and so does a chunk that fails to load (the next call tries again).
 */
export function loadLessonMeta(id: string): Promise<LessonMeta | null> {
  if (!Object.hasOwn(metas, id)) return Promise.resolve(null);
  const done = loaded.get(id);
  if (done) return Promise.resolve(done);
  let wait = pending.get(id);
  if (!wait) {
    const load = metas[id];
    wait = (load ? load() : Promise.reject(new Error(`No meta loader for lesson ${id}`))).then(
      (module) => {
        loaded.set(id, module.default);
        Object.assign(loadedConceptSummaries, module.default.conceptSummaries);
        return module.default;
      },
      () => {
        pending.delete(id);
        return null;
      },
    );
    pending.set(id, wait);
  }
  return wait;
}

/** The metas of several lessons, in the order asked; an id without one is left out. Never throws. */
export async function loadLessonMetas(ids: Iterable<string | undefined | null>): Promise<void> {
  const wanted = [...new Set(ids)].filter((id): id is string => typeof id === "string");
  await Promise.all(wanted.map((id) => loadLessonMeta(id)));
}

/**
 * The meta of a lesson for a component: the cached one at once when a loader already read it, else
 * `null` until its chunk arrives (and `null` for good when it cannot load or the id is unknown).
 */
export function useLessonMeta(id: string | undefined): LessonMeta | null {
  const [meta, setMeta] = useState<LessonMeta | null>(() =>
    id === undefined ? null : (lessonMetaNow(id) ?? null),
  );
  useEffect(() => {
    if (id === undefined) {
      setMeta(null);
      return;
    }
    const now = lessonMetaNow(id);
    if (now) {
      setMeta(now);
      return;
    }
    let live = true;
    loadLessonMeta(id).then((value) => {
      if (live) setMeta(value);
    });
    return () => {
      live = false;
    };
  }, [id]);
  return meta;
}

/** The heading text of one screen of a meta, or `undefined` when the screen has none. */
export function headingIn(meta: LessonMeta | null | undefined, stepId: string): string | undefined {
  if (!meta || !Object.hasOwn(meta.stepHeadings, stepId)) return undefined;
  return meta.stepHeadings[stepId];
}

/** The heading of a screen of a lesson a meta links to (its `linkedHeadings`), if it has one. */
export function linkedHeadingIn(
  meta: LessonMeta | null | undefined,
  lessonId: string,
  stepId: string,
): string | undefined {
  if (!meta || !Object.hasOwn(meta.linkedHeadings, lessonId)) return undefined;
  const steps = meta.linkedHeadings[lessonId];
  return steps && Object.hasOwn(steps, stepId) ? steps[stepId] : undefined;
}

/** The cited registry ids of one screen of a meta, in source-line order (empty when none). */
export function citationsIn(
  meta: LessonMeta | null | undefined,
  stepId: string,
): readonly string[] {
  if (!meta || !Object.hasOwn(meta.citations, stepId)) return [];
  return meta.citations[stepId] ?? [];
}

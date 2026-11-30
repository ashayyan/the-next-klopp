// What a claim component needs from around it: the current screen's citation list (its chip
// numbers), the registry lookup, the glossary lookup, the build date (Recheck due) and whether this
// is a dev build (Source missing). The lesson frame provides it per screen from the lesson's meta
// chunk (08-01), a review card from its lesson's meta; tests inject their own. Outside a provider
// nothing resolves: the shell carries no source, dataset or glossary entry (ADR 0026).
import { createContext, useContext } from "react";
import type { LessonMeta } from "../lessonMeta.ts";
import {
  buildDate,
  type DatasetSummary,
  type GlossarySummary,
  type SourceSummary,
} from "../lessons.ts";

export interface ClaimScope {
  /** Cited registry ids of this screen in source-line order: chip n is `citations[n - 1]`. */
  citations: readonly string[];
  source: (id: string) => SourceSummary | undefined;
  /** The dataset behind a "<dataset>/<version>" id (a `data:` citation key without its prefix). */
  dataset: (id: string) => DatasetSummary | undefined;
  /** The glossary entry behind a `<Term id>` (08-01); absent outside a lesson. */
  term?: (id: string) => GlossarySummary | undefined;
  /** YYYY-MM-DD. */
  buildDate: string;
  dev: boolean;
}

export const DEFAULT_CLAIM_SCOPE: ClaimScope = {
  citations: [],
  source: () => undefined,
  dataset: () => undefined,
  buildDate,
  dev: import.meta.env.DEV,
};

/** A key of a meta record, never an inherited name ("constructor"). */
function own<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined;
}

/**
 * The claim scope of one lesson's screen: chips number `citations` in order; sources, datasets and
 * glossary terms come from the lesson's meta. A meta that has not loaded resolves nothing.
 */
export function metaScope(
  meta: LessonMeta | null | undefined,
  citations: readonly string[],
): ClaimScope {
  if (!meta) return { ...DEFAULT_CLAIM_SCOPE, citations };
  return {
    ...DEFAULT_CLAIM_SCOPE,
    citations,
    source: (id) => own(meta.sources, id),
    dataset: (id) =>
      own(meta.datasets, id.startsWith(DATA_PREFIX) ? id.slice(DATA_PREFIX.length) : id),
    term: (id) => own(meta.glossary, id),
  };
}

export const ClaimScopeContext = createContext<ClaimScope>(DEFAULT_CLAIM_SCOPE);

export function useClaimScope(): ClaimScope {
  return useContext(ClaimScopeContext);
}

/** Citation keys of a data-bound stat's dataset start with this. */
export const DATA_PREFIX = "data:";

/**
 * `data:<dataset>/<version>` for a data file `<dataset>/<version>/<file>`, else `null`. The same
 * key the build's stepCitationOrder writes (scripts/lib/content/claims.ts, not bundled here).
 */
export function dataCitationKey(file: string): string | null {
  const [dataset, version] = file.split("/");
  return dataset && version ? `${DATA_PREFIX}${dataset}/${version}` : null;
}

/** The citation key of a cited id: an alias resolves to its registry id; a data key stays. */
export function citationKey(scope: ClaimScope, cited: string): string {
  if (cited.startsWith(DATA_PREFIX)) return cited;
  return scope.source(cited)?.id ?? cited;
}

/** The dataset behind a `data:<dataset>/<version>` citation key. */
export function datasetOf(scope: ClaimScope, key: string): DatasetSummary | undefined {
  return key.startsWith(DATA_PREFIX) ? scope.dataset(key.slice(DATA_PREFIX.length)) : undefined;
}

/** The chip number of a cited id on this screen, or `null` when the screen does not list it. */
export function citationNumber(scope: ClaimScope, cited: string): number | null {
  const at = scope.citations.indexOf(citationKey(scope, cited));
  return at === -1 ? null : at + 1;
}

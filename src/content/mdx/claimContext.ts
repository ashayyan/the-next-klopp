// What a claim component needs from around it: the current screen's citation list (its chip
// numbers), the registry lookup, the build date (Recheck due) and whether this is a dev build
// (Source missing). The lesson frame provides it per screen; tests inject their own. Outside a
// provider (MDX on its own) the build's virtual module answers and no screen has citations.
import { createContext, useContext } from "react";
import {
  buildDate,
  type DatasetSummary,
  datasetByKey,
  type SourceSummary,
  sourceById,
} from "../lessons.ts";

export interface ClaimScope {
  /** Cited registry ids of this screen in source-line order: chip n is `citations[n - 1]`. */
  citations: readonly string[];
  source: (id: string) => SourceSummary | undefined;
  /** The dataset behind a "<dataset>/<version>" id (a `data:` citation key without its prefix). */
  dataset: (id: string) => DatasetSummary | undefined;
  /** YYYY-MM-DD. */
  buildDate: string;
  dev: boolean;
}

export const DEFAULT_CLAIM_SCOPE: ClaimScope = {
  citations: [],
  source: sourceById,
  dataset: datasetByKey,
  buildDate,
  dev: import.meta.env.DEV,
};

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

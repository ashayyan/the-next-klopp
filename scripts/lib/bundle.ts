// Pure dist bundle checker (PIPE-03, ADR 0008 "Deploy deny-manifest"). No I/O.
// Erasable TypeScript only so `node file.ts` native type stripping can run it.

import { z } from "zod";
import { type DenyManifest, matches, normaliseGlobPath } from "./globs.ts";

export interface DistFile {
  /** Relative to dist, forward slashes. */
  path: string;
  bytes: number;
  sha256: string;
  /** Text for the text-like extensions listed in check-bundle.ts only; null for everything else. */
  text: string | null;
}

export interface BundleViolation {
  rule:
    | "denied"
    | "unlisted-data"
    | "oversize"
    | "catalog"
    | "marker"
    | "dev-leak"
    | "fixture-leak"
    | "content-leak"
    | "symlink";
  path: string;
  detail: string;
}

const OPEN_LICENCES: readonly string[] = ["CC-BY-4.0"];

/**
 * Text that exists only in a dev-only module (routes under /dev, gated by import.meta.env.DEV).
 * Any of it in a built code chunk means a dev route, or the raw DESIGN.md it imports, shipped in the
 * study build. Each marker is copied from its source; check-bundle.test.ts asserts it is still there,
 * so a copy edit fails a test instead of silently disarming the check.
 */
export const DEV_ONLY_MARKERS: readonly { marker: string; source: string }[] = [
  { marker: "left out of the study build", source: "src/routes/dev.tsx" },
  { marker: "Dev view of the canonical pitch", source: "src/routes/dev-pitch.tsx" },
  {
    marker: "Every primitive and interaction, with its states",
    source: "src/routes/dev-gallery.tsx",
  },
  {
    marker: "The picked direction renders the two sample lesson screens",
    source: "src/routes/dev-directions.tsx",
  },
  {
    marker: "Phase 10 rebrand candidates",
    source: "src/routes/dev-directions.tsx",
  },
  {
    marker: "This page exists so the review command can be tested",
    source: "src/routes/dev-review-fixture.tsx",
  },
  // Dev-only lesson strings (05-19): the dev badge, the draft badges, and the two lesson-frame
  // fallbacks. None of them may reach the study build; each is dropped by import.meta.env.DEV.
  { marker: "Drafts visible", source: "src/ui/shell/AppBar.tsx" },
  { marker: "Ready to ship", source: "src/content/runtime/badges.ts" },
  { marker: "In review", source: "src/content/runtime/badges.ts" },
  {
    marker: "is not built yet; showing the concept layout",
    source: "src/content/runtime/LessonFrame.tsx",
  },
  {
    marker: "is registered. Add it to src/interactions/registry.ts",
    source: "src/content/runtime/InteractionSlot.tsx",
  },
  // The dev-only chip beside words whose glossary id does not resolve (06-05).
  { marker: "Glossary term missing", source: "src/content/mdx/Term.tsx" },
  // DirectionScope imports docs/DESIGN.md?raw; its first section heading marks the whole file.
  { marker: "## 1. Principles and anti-slop rules", source: "docs/DESIGN.md" },
];

/**
 * Text that exists only in code the fixtures build adds for the walker and the screen review (the
 * seed and clock hooks, D-07). The fixtures build in dist-walker/ contains it on purpose; any other
 * build (study, Vercel) must not, so the check fails on it unless `--allow-fixtures` is given
 * (rule `fixture-leak`, T-06-12). Each marker is copied from its source; check-bundle.test.ts
 * asserts it is still there.
 */
export const FIXTURES_ONLY_MARKERS: readonly { marker: string; source: string }[] = [
  { marker: "tnk walker hooks: fixtures build only", source: "src/progress/walker-hooks.ts" },
];

/**
 * The built chunk of the walker hooks is named after its source module. Its name is a second signal,
 * independent of the marker text, so a dropped `console.warn` cannot disarm `fixture-leak` (WR-C02).
 */
const FIXTURES_ONLY_CHUNK = /^assets\/(?:.*\/)?walker-hooks/i;

const CatalogSchema = z.object({
  datasets: z.array(
    z.object({
      dataset: z.string(),
      version: z.string(),
      license: z.string(),
      files: z.array(z.object({ path: z.string(), sha256: z.string(), bytes: z.number() })),
    }),
  ),
});

/** Hashed code chunks may be named after a source module; only their content is scanned. */
function isCodeAsset(path: string): boolean {
  return /^assets\/.+\.(?:js|css|map)$/i.test(path);
}

function isDataPath(path: string): boolean {
  return path.toLowerCase().startsWith("data/");
}

/** Data-like files must live under data/ and a ship directory, wherever they sit in dist/. */
const DATA_EXTENSIONS = /\.(?:parquet|csv|tsv|zip|ndjson|jsonl|xml|arrow|feather)$/i;

function matchesAny(path: string, globs: readonly string[]): boolean {
  return globs.some((g) => matches(path, g));
}

/** Files in dist/ appear without the `public/` prefix, so test both forms. */
function matchesInScope(path: string, globs: readonly string[]): boolean {
  return matchesAny(path, globs) || matchesAny(`public/${path}`, globs);
}

export interface BundleOptions {
  /**
   * Titles of lessons that must not ship (drafts, in review, fixtures). Any of them inside a code
   * chunk under assets/ is a content leak. Built from content/lesson-manifest.json by check-bundle.ts.
   */
  leakTitles: readonly string[];
  /**
   * Ids of the same lessons (WR-08). Kebab ASCII, so they survive minification unchanged: a quoted
   * id or its `/learn/<id>` route in a code chunk is a leak even when the title is not there (an
   * MDX chunk never holds the spec title).
   */
  leakIds?: readonly string[];
  /**
   * Text of a content file that is not shipped (ADR 0020: the course names of a draft
   * content/pfsa/pfsa.json). Matched in every form a title may take; inside a code chunk it is a
   * content leak. Built by check-bundle.ts from the file's own status.
   */
  leakTexts?: readonly string[];
  /**
   * True for the fixtures build (`--allow-fixtures`): the seed and clock hooks are expected there,
   * so FIXTURES_ONLY_MARKERS are not checked. DEV_ONLY_MARKERS still are.
   */
  allowFixtures?: boolean;
}

const hex4 = (code: number) => code.toString(16).padStart(4, "0");

/** Every form a title may take in a minified chunk: raw, JSON-escaped, non-ASCII as `\uXXXX`. */
export function titleForms(title: string): string[] {
  const json = JSON.stringify(title).slice(1, -1);
  let lower = "";
  let upper = "";
  for (const char of json) {
    const code = char.charCodeAt(0);
    lower += code > 0x7f ? `\\u${hex4(code)}` : char;
    upper += code > 0x7f ? `\\u${hex4(code).toUpperCase()}` : char;
  }
  return [...new Set([title, json, lower, upper])];
}

/**
 * A `concept:` prop holding a quoted concept id, as a shipped lesson's "Where this leads" row writes
 * it (`<ConnectRow concept="ball-in-and-out-of-play">`). A concept id is public (the concept map and
 * the row's own "Coming next" text) and by convention equals the id of the lesson that will teach
 * it, so the row names a lesson that is not shipped yet by design (08-26). It is not that lesson's
 * content.
 */
const CONCEPT_PROP = /(concept:\s*)(["'`])[a-z0-9-]+\2/g;

/** The chunk text with every `concept:` prop value blanked, so an id matches only where it is a lesson. */
export function withoutConceptRefs(text: string): string {
  return text.replace(CONCEPT_PROP, "$1$2$2");
}

/** The forms of a lesson id that betray it in a chunk: quoted, or as its lesson route. */
export function idForms(id: string): string[] {
  return [`"${id}"`, `'${id}'`, `\`${id}\``, `/learn/${id}`];
}

export function checkBundle(
  files: readonly DistFile[],
  manifest: DenyManifest,
  catalog: unknown | null,
  options: BundleOptions = { leakTitles: [] },
): BundleViolation[] {
  const out: BundleViolation[] = [];
  const denied = new Set<string>();

  for (const f of files) {
    const path = normaliseGlobPath(f.path);

    if (!isCodeAsset(path) && matchesInScope(path, manifest.denyGlobs)) {
      out.push({ rule: "denied", path, detail: "matches a deny-manifest glob" });
      denied.add(path);
    }

    if (!isDataPath(path) && DATA_EXTENSIONS.test(path) && !denied.has(path)) {
      out.push({
        rule: "unlisted-data",
        path,
        detail: "data file outside data/ and the ship directories",
      });
    }

    if (f.bytes > manifest.limits.assetFileBytes) {
      out.push({
        rule: "oversize",
        path,
        detail: `${f.bytes} bytes > ${manifest.limits.assetFileBytes}`,
      });
    }

    if (!options.allowFixtures && FIXTURES_ONLY_CHUNK.test(path)) {
      out.push({
        rule: "fixture-leak",
        path,
        detail: "is the chunk of src/progress/walker-hooks.ts",
      });
    }

    if (f.text !== null) {
      const lower = f.text.toLowerCase();
      for (const marker of manifest.contentMarkers) {
        if (lower.includes(marker.toLowerCase())) {
          out.push({ rule: "marker", path, detail: `contains "${marker}"` });
        }
      }
      if (isCodeAsset(path)) {
        for (const { marker, source } of DEV_ONLY_MARKERS) {
          if (f.text.includes(marker)) {
            out.push({ rule: "dev-leak", path, detail: `contains dev-only text from ${source}` });
          }
        }
        if (!options.allowFixtures) {
          for (const { marker, source } of FIXTURES_ONLY_MARKERS) {
            if (f.text.includes(marker)) {
              out.push({
                rule: "fixture-leak",
                path,
                detail: `contains fixtures-build-only text from ${source}`,
              });
            }
          }
        }
        for (const title of options.leakTitles) {
          if (title.length > 0 && titleForms(title).some((form) => f.text?.includes(form))) {
            out.push({
              rule: "content-leak",
              path,
              detail: `contains the title of a lesson that is not shipped: "${title}"`,
            });
          }
        }
        for (const text of options.leakTexts ?? []) {
          if (text.length > 0 && titleForms(text).some((form) => f.text?.includes(form))) {
            out.push({
              rule: "content-leak",
              path,
              detail: `contains text of a content file that is not shipped: "${text}"`,
            });
          }
        }
        const idText = withoutConceptRefs(f.text);
        for (const id of options.leakIds ?? []) {
          if (id.length > 0 && idForms(id).some((form) => idText.includes(form))) {
            out.push({
              rule: "content-leak",
              path,
              detail: `contains the id of a lesson that is not shipped: "${id}"`,
            });
          }
        }
      }
    }
  }

  const dataFiles = files
    .map((f) => ({ ...f, path: normaliseGlobPath(f.path) }))
    .filter((f) => isDataPath(f.path));

  let dataTotal = 0;
  for (const f of dataFiles) {
    dataTotal += f.bytes;
    if (f.bytes > manifest.limits.dataFileBytes) {
      out.push({
        rule: "oversize",
        path: f.path,
        detail: `${f.bytes} bytes > ${manifest.limits.dataFileBytes} (data file)`,
      });
    }
    const isCatalog = f.path.toLowerCase() === "data/catalog.json";
    if (!isCatalog && !denied.has(f.path) && !matchesInScope(f.path, manifest.shipDirs)) {
      out.push({
        rule: "unlisted-data",
        path: f.path,
        detail: "data file outside the ship directories",
      });
    }
  }
  if (dataTotal > manifest.limits.dataTotalBytes) {
    out.push({
      rule: "oversize",
      path: "data/",
      detail: `${dataTotal} bytes > ${manifest.limits.dataTotalBytes} (data total)`,
    });
  }

  const shipped = dataFiles.filter(
    (f) => f.path.toLowerCase() !== "data/catalog.json" && !denied.has(f.path),
  );
  if (shipped.length === 0) return out;

  const parsed = catalog === null ? null : CatalogSchema.safeParse(catalog);
  if (parsed === null || !parsed.success) {
    out.push({
      rule: "catalog",
      path: "data/catalog.json",
      detail:
        parsed === null
          ? "data files present but no catalog"
          : "catalog does not match the expected shape",
    });
    return out;
  }

  const listed = new Map<string, { sha256: string; bytes: number; license: string }>();
  for (const ds of parsed.data.datasets) {
    for (const entry of ds.files) {
      listed.set(entry.path.toLowerCase(), {
        sha256: entry.sha256,
        bytes: entry.bytes,
        license: ds.license,
      });
    }
  }

  for (const f of shipped) {
    const entry = listed.get(f.path.slice("data/".length).toLowerCase());
    if (!entry) {
      out.push({ rule: "catalog", path: f.path, detail: "not listed in catalog.json" });
      continue;
    }
    if (entry.sha256 !== f.sha256 || entry.bytes !== f.bytes) {
      out.push({ rule: "catalog", path: f.path, detail: "sha256 or size differs from catalog" });
    }
    if (!OPEN_LICENCES.includes(entry.license)) {
      out.push({
        rule: "catalog",
        path: f.path,
        detail: `licence ${entry.license} is not in ${OPEN_LICENCES.join(", ")}`,
      });
    }
  }
  return out;
}

// Data-ref rule (CONT-02, threat T-05-28): every data ref a lesson uses resolves to a published,
// licence-clean artifact. Refs come from the spec (`dataRefs[]`, every `steps[].dataRefs`, every
// interaction props value under the key `scene` or `data`) and the MDX (every `<Stat data>` and
// `<Visual scene>`). A ref `<dataset>/<version>/<file>` resolves when public/data/catalog.json
// lists that dataset and version with the file in `files[]` and that version's manifest.json
// carries the same version. A local-only dataset (ADR 0008, deploy/deny-manifest.json) resolves
// against data/<dataset>/<version>/manifest.json on disk, and in a shippable or shipped lesson is
// reported as local-only before any existence check. A ref used by a component or interaction but
// missing from the spec's `dataRefs[]` is reported too. Messages follow UI-SPEC "Terminal copy".
// Erasable TypeScript only.
import { dataRefOf, extractClaims } from "../claims.ts";
import { asNode, isJsxElement, lineOf, type MdNode, stringAttribute, walk } from "../parse.ts";
import { lineIn } from "./ids.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";

const SHIP_STATUSES = new Set(["shippable", "shipped"]);
const REF = /^([a-z0-9-]+)\/(v\d+-[a-z0-9]+)\/([A-Za-z0-9._-]+)$/;
const PROP_KEYS = new Set(["scene", "data"]);

interface RefUse {
  ref: string;
  file: string;
  line: number;
  /** Step id for a component or interaction use; `null` for the spec's own lists. */
  step: string | null;
}

interface CatalogDataset {
  dataset?: unknown;
  version?: unknown;
  files?: unknown;
}

function catalogDatasets(catalog: unknown): CatalogDataset[] {
  const datasets = (catalog as { datasets?: unknown } | null)?.datasets;
  return Array.isArray(datasets) ? (datasets as CatalogDataset[]) : [];
}

function manifestVersion(manifest: unknown): unknown {
  return (manifest as { version?: unknown } | null)?.version;
}

function listsPath(files: unknown, path: string): boolean {
  return Array.isArray(files) && files.some((f) => (f as { path?: unknown } | null)?.path === path);
}

/** Published: in the catalog, file listed, manifest present with the same version. */
function isPublished(ref: string, ctx: RuleContext): boolean {
  const match = REF.exec(ref);
  if (!match) return false;
  const [, dataset, version] = match;
  const key = `${dataset}/${version}`;
  const entry = catalogDatasets(ctx.catalog).find(
    (d) => d.dataset === dataset && d.version === version,
  );
  return (
    entry !== undefined &&
    listsPath(entry.files, ref) &&
    manifestVersion(ctx.publishedManifests[key]) === version
  );
}

/** On disk under data/: manifest present with the same version and listing the file. */
function isLocal(ref: string, ctx: RuleContext): boolean {
  const match = REF.exec(ref);
  if (!match) return false;
  const [, dataset, version, file] = match;
  const manifest = ctx.localManifests[`${dataset}/${version}`] as { files?: unknown } | undefined;
  return manifestVersion(manifest) === version && listsPath(manifest?.files, file as string);
}

function datasetOf(ref: string): string {
  return ref.split("/")[0] ?? "";
}

/** String values under the keys `scene` or `data`, at any depth of interaction props. */
function propRefs(value: unknown, out: string[], key: string | null = null): void {
  if (typeof value === "string") {
    if (key !== null && PROP_KEYS.has(key)) out.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) propRefs(item, out, key);
    return;
  }
  if (typeof value === "object" && value !== null) {
    for (const [k, v] of Object.entries(value)) propRefs(v, out, k);
  }
}

function enclosingStep(ancestors: readonly MdNode[]): string {
  const step = ancestors.find((a) => a.type === "mdxJsxFlowElement" && a.name === "Step");
  return step ? (stringAttribute(step, "id") ?? "") : "";
}

/** Spec list uses first, then interaction props, then MDX components, each in document order. */
function collectUses(lesson: LessonInput): { listed: RefUse[]; components: RefUse[] } {
  const spec = lesson.spec;
  const listed: RefUse[] = [];
  const components: RefUse[] = [];
  const specUse = (ref: string, step: string | null): RefUse => ({
    ref,
    file: lesson.specPath,
    line: lineIn(lesson.specText, ref),
    step,
  });
  if (spec) {
    for (const ref of spec.dataRefs) listed.push(specUse(ref, null));
    for (const step of spec.steps) {
      for (const ref of step.dataRefs) listed.push(specUse(ref, null));
    }
    for (const step of spec.steps) {
      const refs: string[] = [];
      propRefs(step.interaction?.props, refs);
      for (const ref of refs) components.push(specUse(ref, step.screen ?? step.id));
    }
  }
  if (!lesson.parseError) {
    for (const claim of extractClaims(lesson.tree)) {
      if (claim.dataRef === null) continue;
      components.push({
        ref: claim.dataRef,
        file: lesson.mdxPath,
        line: claim.line,
        step: claim.stepId,
      });
    }
    walk(asNode(lesson.tree), (node, ancestors) => {
      if (!isJsxElement(node) || node.name !== "Visual") return;
      const ref = dataRefOf(stringAttribute(node, "scene"));
      if (ref === null) return;
      components.push({
        ref,
        file: lesson.mdxPath,
        line: lineOf(node),
        step: enclosingStep(ancestors),
      });
    });
  }
  return { listed, components };
}

function dataRef(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const issues: Issue[] = [];
  const add = (use: RefUse, message: string) =>
    issues.push({ file: use.file, line: use.line, ruleId: "data-ref", message });
  const localOnly = new Set(ctx.denyManifest?.localOnlyDatasets ?? []);
  const ships = lesson.spec !== null && SHIP_STATUSES.has(lesson.spec.status);
  const { listed, components } = collectUses(lesson);

  // Resolution: once per distinct ref, at the first place it is used.
  const seen = new Set<string>();
  for (const use of [...listed, ...components]) {
    if (seen.has(use.ref)) continue;
    seen.add(use.ref);
    if (localOnly.has(datasetOf(use.ref))) {
      if (ships) {
        add(
          use,
          `Data ref “${use.ref}” points at local-only data (ADR 0008), so this lesson can’t ship. Use a CC BY dataset or keep the lesson in draft.`,
        );
        continue;
      }
      if (isLocal(use.ref, ctx)) continue;
    } else if (isPublished(use.ref, ctx)) {
      continue;
    }
    add(
      use,
      `Data ref “${use.ref}” has no published artifact with that version. Run npm run data, or pin the version in the dataset’s manifest.json.`,
    );
  }

  // Completeness: dataRefs[] lists every ref a component or interaction uses.
  const declared = new Set(lesson.spec?.dataRefs ?? []);
  for (const use of components) {
    if (declared.has(use.ref)) continue;
    add(
      use,
      `Data ref “${use.ref}” is used in step “${use.step ?? ""}” but missing from dataRefs[] in lesson.json. Add it there.`,
    );
  }
  return issues;
}

export const dataRules: readonly RuleEntry[] = [{ id: "data-ref", run: dataRef }];

// `<Term id="…">words</Term>` in lesson MDX (LRN-02, D-13): the words open their glossary card in
// place. The entry comes from the lesson's meta chunk through the claim scope (only the terms that
// lesson marks, 08-01), so a lesson file holds no definition text and the shell holds none either. The card shows the term, the definition,
// the entry's visual when it has one, and one source line per registry source. An unknown id shows
// the words and, in the dev build only, a danger chip; the validator stops it from shipping.
import type { ReactNode } from "react";
import { glyph } from "../../pitch/glyphs/registry.ts";
import { parseScene } from "../../scene/validate.ts";
import { type GlossarySource, GlossaryTerm } from "../../ui/lesson/GlossaryCard.tsx";
import { useDataRef } from "../data.ts";
import type { GlossarySummary, SourceSummary } from "../lessons.ts";
import { useClaimScope } from "./claimContext.ts";
import { SceneStill } from "./SceneStill.tsx";

export interface TermProps {
  /** The glossary id in content/glossary.json. */
  id: string;
  children?: ReactNode;
}

/** The dev-only stand-in beside words whose glossary id does not resolve. */
function MissingTermChip() {
  return (
    <span
      data-claim-meta
      data-glossary-missing
      className="ml-1 inline-block min-h-6 rounded-sm border border-danger px-1 align-baseline font-semibold text-danger text-label leading-[22px]"
    >
      Glossary term missing
    </span>
  );
}

/** The glyph swatch beside its legend label ("Zone"); a team placeholder is dropped. */
function GlyphVisual({ id }: { id: string }) {
  let entry: ReturnType<typeof glyph>;
  try {
    entry = glyph(id);
  } catch {
    return null;
  }
  const Sample = entry.sample;
  return (
    <div className="flex items-center gap-2">
      <Sample />
      <span className="text-label">{entry.label.replace(" — {team}", "")}</span>
    </div>
  );
}

/**
 * A static 240 px still of a published scene with its collapsed legend. While the scene loads, and
 * if it fails to load or break the scene schema, the slot shows nothing: the definition and the
 * source line still read alone.
 */
function SceneVisual({ refId, t }: { refId: string; t?: number }) {
  const state = useDataRef(refId);
  if (state?.status !== "ready") return null;
  const parsed = parseScene(state.value);
  if (!parsed.ok) return null;
  return <SceneStill scene={parsed.scene} at="start" t={t} compact />;
}

function visualOf(visual: GlossarySummary["visual"]): ReactNode {
  if (!visual) return undefined;
  return visual.kind === "glyph" ? (
    <GlyphVisual id={visual.id} />
  ) : (
    <SceneVisual refId={visual.ref} t={visual.t} />
  );
}

function sourcesOf(
  ids: readonly string[],
  lookup: (id: string) => SourceSummary | undefined,
): GlossarySource[] {
  const out: GlossarySource[] = [];
  for (const id of ids) {
    const source = lookup(id);
    if (source) out.push({ publisher: source.publisher, title: source.title, url: source.url });
  }
  return out;
}

export function Term({ id, children }: TermProps) {
  const scope = useClaimScope();
  const entry = scope.term?.(id);
  if (!entry) {
    return (
      <>
        {children}
        {import.meta.env.DEV ? <MissingTermChip /> : null}
      </>
    );
  }
  return (
    <GlossaryTerm
      term={entry.term}
      definition={entry.definition}
      visual={visualOf(entry.visual)}
      sources={sourcesOf(entry.sources, scope.source)}
    >
      {children}
    </GlossaryTerm>
  );
}

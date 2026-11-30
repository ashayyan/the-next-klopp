import { useId, useState } from "react";
import type { Scene } from "../../scene/schema.ts";
import { type AnswerGlyphId, answerGlyphsFor } from "../glyphs/answerRegistry.ts";
import { type BoardGlyphId, boardGlyphsFor } from "../glyphs/boardRegistry.ts";
import { type LawGlyphId, lawGlyphsFor } from "../glyphs/lawRegistry.ts";
import { GLYPHS, type GlyphEntry, type GlyphId } from "../glyphs/registry.ts";
import { type SizeGlyphId, sizeGlyphsFor } from "../glyphs/sizeRegistry.ts";
import { describeDiscText, glyphIdsForScene, sampleDiscText } from "./glyphIds.ts";

export interface LegendProps {
  /** The scene on the pitch, or null for a pitch with no scene. */
  scene: Scene | null;
  /** True when the Canvas density layer is drawn. */
  density: boolean;
  /** Glyph ids drawn outside the scene (dev overlays such as the probe point). */
  extraGlyphs?: readonly GlyphId[];
  /**
   * Answer notation ids drawn on the pitch (ADR 0014), listed after the scene entries in the order
   * of the answer registry. Only the ids given are listed.
   */
  answerGlyphs?: readonly AnswerGlyphId[];
  /**
   * Pitch-size notation ids drawn on the pitch (ADR 0016), listed after the answer entries in the
   * order of the size registry. Only the ids given are listed.
   */
  sizeGlyphs?: readonly SizeGlyphId[];
  /**
   * Law notation ids drawn on the pitch (ADR 0023), listed after the size entries in the order of
   * the law registry. Only the ids given are listed.
   */
  lawGlyphs?: readonly LawGlyphId[];
  /**
   * Board notation ids drawn on the pitch (ADR 0023), listed after the law entries in the order of
   * the board registry. Only the ids given are listed.
   */
  boardGlyphs?: readonly BoardGlyphId[];
  /**
   * Legend state on first render. Default: expanded from 768 px and collapsed under it, so a phone
   * keeps the pitch and the task in view; the collapsed legend still names every swatch.
   */
  initialExpanded?: boolean;
  /** Sticks to the top of its column from 1024 px. Default true (the /dev/pitch side column). */
  sticky?: boolean;
  /** Grid classes for the expanded list. Default: 1 column, 2 from 600 px, 1 again from 1024 px. */
  columnsClassName?: string;
}

/** Under this width (px) the legend starts collapsed (06-UI review fix 2). */
export const LEGEND_COLLAPSE_BELOW_PX = 768;

/** Expanded from 768 px; expanded too where the width cannot be asked (no matchMedia). */
function defaultExpanded(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return true;
  return window.matchMedia(`(min-width: ${LEGEND_COLLAPSE_BELOW_PX}px)`).matches;
}

const DEFAULT_COLUMNS = "grid-cols-1 min-[600px]:grid-cols-2 lg:grid-cols-1";

function labelFor(entry: GlyphEntry, scene: Scene | null): string {
  if (!entry.label.includes("{team}")) return entry.label;
  const side = entry.id.endsWith("-b") ? "b" : "a";
  const team = scene?.teams.find((t) => t.side === side);
  // Without a team name the dash and the placeholder go, so no brace ever reaches the screen. A team
  // with only the generic name ("Team A") drops the suffix too: "Team A player", not
  // "Team A player — Team A".
  const bare = entry.label.replace(" — {team}", "");
  if (!team || bare.includes(team.name)) return bare;
  return entry.label.replace("{team}", team.name);
}

/** The registry description with the disc text the scene actually shows (DESIGN.md section 4). */
function descriptionFor(entry: GlyphEntry, scene: Scene | null): string {
  return describeDiscText(entry.description, scene, entry.id.endsWith("-b") ? "b" : "a");
}

/**
 * The notation legend: always visible, generated from the glyph ids the scene draws, in registry
 * order. Two states only, expanded and collapsed. Collapsed keeps every swatch with its label so no
 * entry is ever a bare shape or colour (03-UI-SPEC "Legend Contract").
 */
export function Legend({
  scene,
  density,
  extraGlyphs = [],
  answerGlyphs = [],
  sizeGlyphs = [],
  lawGlyphs = [],
  boardGlyphs = [],
  initialExpanded,
  sticky = true,
  columnsClassName = DEFAULT_COLUMNS,
}: LegendProps) {
  const headingId = useId();
  const listId = useId();
  const [expanded, setExpanded] = useState(() => initialExpanded ?? defaultExpanded());
  const ids: readonly GlyphId[] = [
    ...(scene ? glyphIdsForScene(scene, { density }) : []),
    ...extraGlyphs,
  ];
  const sceneEntries = GLYPHS.filter((g) => ids.includes(g.id));
  const answerEntries = answerGlyphsFor(answerGlyphs);
  const sizeEntries = sizeGlyphsFor(sizeGlyphs);
  const lawEntries = lawGlyphsFor(lawGlyphs);
  const boardEntries = boardGlyphsFor(boardGlyphs);
  const entries: readonly {
    id: string;
    label: string;
    description: string;
    sample: GlyphEntry["sample"];
    /** The disc text a player swatch shows; answer entries have none. */
    text: string | null | undefined;
  }[] = [
    ...sceneEntries.map((entry) => ({
      id: entry.id,
      label: labelFor(entry, scene),
      description: descriptionFor(entry, scene),
      sample: entry.sample,
      text: sampleDiscText(scene, entry.id),
    })),
    ...answerEntries.map((entry) => ({ ...entry, text: null })),
    ...sizeEntries.map((entry) => ({ ...entry, text: null })),
    ...lawEntries.map((entry) => ({ ...entry, text: null })),
    ...boardEntries.map((entry) => ({ ...entry, text: null })),
  ];

  return (
    <section
      aria-labelledby={headingId}
      data-legend
      data-expanded={expanded}
      className={`bg-surface-panel p-4${sticky ? " lg:sticky lg:top-6" : ""}`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-base leading-tight font-semibold">
          Notation
        </h2>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={listId}
          onClick={() => setExpanded((v) => !v)}
          className="min-h-11 rounded-sm border border-control-border bg-transparent px-3 text-sm text-ink hover:bg-surface-page focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-ring"
        >
          {expanded ? "Collapse notation" : "Expand notation"}
        </button>
      </div>

      {entries.length === 0 ? (
        <p id={listId} className="mt-2 text-sm text-ink-muted">
          No marks to explain yet.
        </p>
      ) : (
        <ul
          id={listId}
          className={
            expanded ? `mt-2 grid gap-2 ${columnsClassName}` : "mt-2 flex flex-wrap gap-x-4 gap-y-2"
          }
        >
          {entries.map((entry) => {
            const Sample = entry.sample;
            return (
              <li
                key={entry.id}
                data-legend-entry={entry.id}
                className="flex min-w-0 items-center gap-1 text-sm leading-snug"
              >
                <Sample text={entry.text} />
                <span className="min-w-0">
                  <span className="text-ink">{entry.label}</span>
                  {expanded ? (
                    <span className="block text-ink-muted">{entry.description}</span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

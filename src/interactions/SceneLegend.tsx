// The Notation legend of a scene inside an interaction: in the lesson frame's legend region when
// there is one (as a `<Visual scene>` does), otherwise right below the pitch. A pitch is never shown
// without the key to its marks (DESIGN.md section 4).
import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLessonFrame } from "../content/runtime/context.ts";
import type { AnswerGlyphId } from "../pitch/glyphs/answerRegistry.ts";
import type { LawGlyphId } from "../pitch/glyphs/lawRegistry.ts";
import type { GlyphId } from "../pitch/glyphs/registry.ts";
import type { SizeGlyphId } from "../pitch/glyphs/sizeRegistry.ts";
import { Legend } from "../pitch/legend/Legend.tsx";
import type { Scene } from "../scene/schema.ts";

export function SceneLegend({
  scene,
  extraGlyphs,
  answerGlyphs,
  sizeGlyphs,
  lawGlyphs,
  lead,
}: {
  scene: Scene | null;
  extraGlyphs?: readonly GlyphId[];
  /** Answer notation drawn on this screen (ADR 0014): before checking "answer-yours", after
   *  checking the rest of them when they are drawn. Listed after the scene entries. */
  answerGlyphs?: readonly AnswerGlyphId[];
  /** Pitch-size notation drawn on this screen (ADR 0016), listed after the answer entries. */
  sizeGlyphs?: readonly SizeGlyphId[];
  /** Law notation drawn on this screen (ADR 0023 and ADR 0037), listed after the size entries. */
  lawGlyphs?: readonly LawGlyphId[];
  /** A line directly above the legend: the "Illustration, not match data." Label of an authored scene (08-17). */
  lead?: ReactNode;
}) {
  const frame = useLessonFrame();
  const legendOnly = (
    <Legend
      scene={scene}
      density={false}
      extraGlyphs={extraGlyphs}
      answerGlyphs={answerGlyphs}
      sizeGlyphs={sizeGlyphs}
      lawGlyphs={lawGlyphs}
      sticky={false}
      columnsClassName="grid-cols-1 md:grid-cols-2 xl:grid-cols-1"
    />
  );
  const legend = lead ? (
    <>
      {lead}
      {legendOnly}
    </>
  ) : (
    legendOnly
  );
  if (!frame) return legend;
  return frame.legendTarget ? createPortal(legend, frame.legendTarget) : null;
}

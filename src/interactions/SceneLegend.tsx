// The Notation legend of a scene inside an interaction: in the lesson frame's legend region when
// there is one (as a `<Visual scene>` does), otherwise right below the pitch. A pitch is never shown
// without the key to its marks (DESIGN.md section 4).
import { createPortal } from "react-dom";
import { useLessonFrame } from "../content/runtime/context.ts";
import type { AnswerGlyphId } from "../pitch/glyphs/answerRegistry.ts";
import type { GlyphId } from "../pitch/glyphs/registry.ts";
import type { SizeGlyphId } from "../pitch/glyphs/sizeRegistry.ts";
import { Legend } from "../pitch/legend/Legend.tsx";
import type { Scene } from "../scene/schema.ts";

export function SceneLegend({
  scene,
  extraGlyphs,
  answerGlyphs,
  sizeGlyphs,
}: {
  scene: Scene | null;
  extraGlyphs?: readonly GlyphId[];
  /** Answer notation drawn on this screen (ADR 0014): before checking "answer-yours", after
   *  checking the rest of them when they are drawn. Listed after the scene entries. */
  answerGlyphs?: readonly AnswerGlyphId[];
  /** Pitch-size notation drawn on this screen (ADR 0016), listed after the answer entries. */
  sizeGlyphs?: readonly SizeGlyphId[];
}) {
  const frame = useLessonFrame();
  const legend = (
    <Legend
      scene={scene}
      density={false}
      extraGlyphs={extraGlyphs}
      answerGlyphs={answerGlyphs}
      sizeGlyphs={sizeGlyphs}
      sticky={false}
      columnsClassName="grid-cols-1 md:grid-cols-2 xl:grid-cols-1"
    />
  );
  if (!frame) return legend;
  return frame.legendTarget ? createPortal(legend, frame.legendTarget) : null;
}

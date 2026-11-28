// `converter-probe` (05-UI-SPEC "Registered interactions"): the Phase 3 converter probe in a lesson.
// The learner types a point in a provider's own coordinates and sees it in canonical metres, drawn
// on a small pitch. It is already inputs, so the registry gives it no separate text version
// (`fallback: "same"`). Done when a converted value is shown with no range error.
//
// Imports ConverterProbe.tsx and probe.ts only, never src/routes/dev-pitch.tsx, so no dev-only
// marker enters a lesson chunk (threat T-05-40).
import { useLayoutEffect, useRef, useState } from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { PointGlyph } from "../../pitch/glyphs/MarkGlyphs.tsx";
import { Pitch } from "../../pitch/Pitch.tsx";
import { autoOrientation } from "../../pitch/view.ts";
import { ConverterProbe, type ProbeInput } from "../../routes/dev-pitch/ConverterProbe.tsx";
import { probeConvert } from "../../routes/dev-pitch/probe.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import type { ConverterProbeProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";

const PITCH = { length: 105, width: 68 } as const;

/** The probe input a step starts with: empty fields on the step's provider (StatsBomb by default). */
export function initialProbe(props: ConverterProbeProps): ProbeInput {
  return { provider: props.provider ?? "statsbomb", xText: "", yText: "" };
}

export default function ConverterProbeInteraction({
  props,
  onDone,
}: InteractionComponentProps<ConverterProbeProps>) {
  const [value, setValue] = useState<ProbeInput>(() => initialProbe(props));
  const [stageRef, width] = useStageWidth(720);
  const result = probeConvert(value.provider, value.xText, value.yText, PITCH);
  const called = useRef(false);

  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (!result.ok || called.current) return;
    called.current = true;
    onDone();
  }, [result.ok, onDone]);

  return (
    <div
      data-converter-probe=""
      data-done={result.ok ? "true" : undefined}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      <div ref={stageRef} className="min-w-0">
        <Pitch
          title="Converted point"
          desc={
            result.ok
              ? `The point at x ${result.point.x.toFixed(2)} metres, y ${result.point.y.toFixed(2)} metres.`
              : "No point yet."
          }
          orientation={autoOrientation(width)}
          length={PITCH.length}
          width={PITCH.width}
        >
          {result.ok ? <PointGlyph at={result.point} label="Probe" /> : null}
        </Pitch>
      </div>
      <SceneLegend scene={null} extraGlyphs={result.ok ? ["point"] : []} />
      <ConverterProbe value={value} onChange={setValue} result={result} />
    </div>
  );
}

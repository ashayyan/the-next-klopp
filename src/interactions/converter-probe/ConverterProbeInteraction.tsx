// `converter-probe` (05-UI-SPEC "Registered interactions"): the Phase 3 converter probe in a lesson.
// The learner types a point in a provider's own coordinates and sees it in canonical metres, drawn
// on a small pitch. It is already inputs, so the registry gives it no separate text version
// (`fallback: "same"`). The step opens on a worked example (the centre spot in the step's
// provider, drawn on the pitch), so the learner never meets a blank board. Done when the learner
// has changed the input and a converted value is shown with no range error.
//
// Imports ConverterProbe.tsx and probe.ts only, never src/routes/dev-pitch.tsx, so no dev-only
// marker enters a lesson chunk (threat T-05-40).
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useStageWidth } from "../../content/mdx/SceneStill.tsx";
import { fromCanonical } from "../../pitch/coords.ts";
import { PointGlyph } from "../../pitch/glyphs/MarkGlyphs.tsx";
import { Pitch } from "../../pitch/Pitch.tsx";
import { autoOrientation } from "../../pitch/view.ts";
import { ConverterProbe, type ProbeInput } from "../../routes/dev-pitch/ConverterProbe.tsx";
import { probeConvert } from "../../routes/dev-pitch/probe.ts";
import { SceneLegend } from "../SceneLegend.tsx";
import type { ConverterProbeProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";

const PITCH = { length: 105, width: 68 } as const;

/** 52.5 stays 52.5, 60 stays 60: no trailing zeros and no float dust. */
function plain(n: number): string {
  return String(Number(n.toFixed(2)));
}

/**
 * The probe input a step starts with: the worked example, the centre spot written in the step's
 * provider (StatsBomb by default), computed by the real converter (Wyscout 50, 50; StatsBomb 60, 40).
 */
export function initialProbe(props: ConverterProbeProps): ProbeInput {
  const provider = props.provider ?? "statsbomb";
  const centre = fromCanonical(
    provider,
    { x: PITCH.length / 2, y: PITCH.width / 2 },
    { pitch: PITCH },
  );
  return { provider, xText: plain(centre.x), yText: plain(centre.y) };
}

/** Shown under the pitch until the learner changes the worked example. */
export const WORKED_EXAMPLE_NOTE =
  "Worked example: the centre spot. Type your own x and y to move the point.";

export default function ConverterProbeInteraction({
  props,
  onDone,
}: InteractionComponentProps<ConverterProbeProps>) {
  const [value, setValue] = useState<ProbeInput>(() => initialProbe(props));
  // The worked example converts on its own; the step is done only once the learner has tried a point.
  const [edited, setEdited] = useState(false);
  const [stageRef, width] = useStageWidth(720);
  const result = probeConvert(value.provider, value.xText, value.yText, PITCH);
  const done = edited && result.ok;
  const called = useRef(false);
  const onChange = useCallback((next: ProbeInput) => {
    setEdited(true);
    setValue(next);
  }, []);

  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (!done || called.current) return;
    called.current = true;
    onDone();
  }, [done, onDone]);

  return (
    <div
      data-converter-probe=""
      data-done={done ? "true" : undefined}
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
      {edited ? null : (
        <p data-worked-example="" className="text-body text-ink-muted">
          {WORKED_EXAMPLE_NOTE}
        </p>
      )}
      {/* Every pitch keeps its legend (DESIGN.md section 4 "Always visible"); with the worked
          example it lists the point, and only a rejected input shows the empty state. */}
      <SceneLegend scene={null} extraGlyphs={result.ok ? ["point"] : []} />

      <ConverterProbe value={value} onChange={onChange} result={result} />
    </div>
  );
}

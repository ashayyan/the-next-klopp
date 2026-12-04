// A still of a published scene for `<Visual scene="…" at="end">` (05-09): the pitch with the scene
// drawn at its first or last frame, the scene's own source line (Phase 3 `scene.source`), and the
// Notation legend. Lesson files name the scene by data ref and never import it. Presentational:
// Visual loads and validates the scene, then hands it here.
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { SceneLayer, visibleNotes } from "../../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { Legend } from "../../pitch/legend/Legend.tsx";
import { Pitch } from "../../pitch/Pitch.tsx";
import { autoOrientation } from "../../pitch/view.ts";
import type { Scene } from "../../scene/schema.ts";

export type StillAt = "start" | "end";

/** The time of the scene's first or last frame, in seconds. */
export function stillTime(scene: Scene, at: StillAt): number {
  const frame = at === "start" ? scene.frames[0] : scene.frames[scene.frames.length - 1];
  return frame?.t ?? 0;
}

/** "Source: {attribution} · Licence: {licence}", the scene source line from Phase 3. */
export function sceneSourceLine(scene: Scene): string {
  return `Source: ${scene.source.attribution} · Licence: ${scene.source.licence}`;
}

/**
 * The measured width of the element `ref` points at; `initial` until it has been measured. It
 * measures in a layout effect so the first paint already has the real width (no 720 px flash, 07-21).
 */
export function useStageWidth(initial: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Read the width at once: a state set in a layout effect is applied before the first paint.
    const box = getComputedStyle(el);
    const first =
      el.clientWidth - Number.parseFloat(box.paddingLeft) - Number.parseFloat(box.paddingRight);
    if (first > 0) setWidth(first);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver((entries) => {
      const w = entries[0]?.contentRect.width;
      if (w !== undefined && w > 0) setWidth(w);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

export interface SceneStillProps {
  scene: Scene;
  at: StillAt;
  /**
   * Where the legend goes: a function that places it (the frame's legend region); by default it
   * renders right under the source line.
   */
  placeLegend?: (legend: ReactNode) => ReactNode;
  /** Draw the frame at this time (seconds) instead of the first or last frame (a glossary card). */
  t?: number;
  /**
   * A small still for a glossary card (06-05): horizontal pitch measured from 240 px, one-column
   * legend, collapsed so the pitch stays small but is never without its key.
   */
  compact?: boolean;
  /**
   * The "Illustration, not match data." Label of an authored scene (08-17): it replaces the source
   * line and sits directly above the legend, wherever the legend is placed.
   */
  illustration?: ReactNode;
}

export function SceneStill({
  scene,
  at,
  placeLegend,
  t: frameTime,
  compact,
  illustration,
}: SceneStillProps) {
  const [stageRef, width] = useStageWidth(compact ? 240 : 720);
  const t = frameTime ?? stillTime(scene, at);
  // Upright pitch on a phone: callouts are numbers on the pitch and their text a numbered list
  // under it (PH-03, STYLE.md §6 "Redraw, do not shrink"; DESIGN.md §7 "Annotation").
  const orientation = compact ? "horizontal" : autoOrientation(width);
  const notes = orientation === "vertical" ? visibleNotes(scene, t) : [];
  const legend = (
    <Legend
      scene={scene}
      density={false}
      sticky={false}
      initialExpanded={!compact}
      columnsClassName={compact ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2 xl:grid-cols-1"}
    />
  );
  const withLabel = illustration ? (
    <>
      {illustration}
      {legend}
    </>
  ) : (
    legend
  );
  return (
    <>
      <div
        ref={stageRef}
        data-scene-still
        data-t={t}
        data-orientation={orientation}
        className="flex min-w-0 flex-col gap-2"
      >
        <Pitch
          title={scene.label}
          desc={describeScene(scene)}
          orientation={orientation}
          initialCssWidth={compact ? 240 : undefined}
          length={scene.pitch.length}
          width={scene.pitch.width}
        >
          <SceneLayer
            scene={scene}
            t={t}
            mode="stepped"
            notes={notes.length > 0 ? "numbered" : "chips"}
          />
        </Pitch>
        {notes.length > 0 ? (
          <ol data-scene-notes className="m-0 flex list-none flex-col gap-1 p-0 text-body">
            {notes.map((note, i) => (
              <li key={note.id} className="flex gap-2">
                <span className="min-w-6 font-mono text-ink-muted tabular-nums">{i + 1}</span>
                <span>{note.text}</span>
              </li>
            ))}
          </ol>
        ) : null}
        {illustration ? null : (
          <p className="text-label text-ink-muted">{sceneSourceLine(scene)}</p>
        )}
      </div>
      {placeLegend ? placeLegend(withLabel) : withLabel}
    </>
  );
}

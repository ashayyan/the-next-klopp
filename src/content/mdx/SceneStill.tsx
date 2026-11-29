// A still of a published scene for `<Visual scene="…" at="end">` (05-09): the pitch with the scene
// drawn at its first or last frame, the scene's own source line (Phase 3 `scene.source`), and the
// Notation legend. Lesson files name the scene by data ref and never import it. Presentational:
// Visual loads and validates the scene, then hands it here.
import { type ReactNode, useEffect, useRef, useState } from "react";
import { SceneLayer } from "../../pitch/glyphs/SceneLayer.tsx";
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

/** The measured width of the element `ref` points at; `initial` until it has been measured. */
export function useStageWidth(initial: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return;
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
}

export function SceneStill({ scene, at, placeLegend }: SceneStillProps) {
  const [stageRef, width] = useStageWidth(720);
  const t = stillTime(scene, at);
  const legend = (
    <Legend
      scene={scene}
      density={false}
      sticky={false}
      columnsClassName="grid-cols-1 md:grid-cols-2 xl:grid-cols-1"
    />
  );
  return (
    <>
      <div ref={stageRef} data-scene-still data-t={t} className="flex min-w-0 flex-col gap-2">
        <Pitch
          title={scene.label}
          desc={describeScene(scene)}
          orientation={autoOrientation(width)}
          length={scene.pitch.length}
          width={scene.pitch.width}
        >
          <SceneLayer scene={scene} t={t} mode="stepped" />
        </Pitch>
        <p className="text-label text-ink-muted">{sceneSourceLine(scene)}</p>
      </div>
      {placeLegend ? placeLegend(legend) : legend}
    </>
  );
}

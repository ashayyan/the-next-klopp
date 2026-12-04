// `<Visual>` inside a `<Step>`: the pitch, chart or scene of the screen. Inside the lesson frame its
// children render through a portal into the frame's visual region, so they sit outside
// `[data-lesson-step]` and add nothing to the step's own word count. They are still on the same
// screen: the validator counts them as `visualWords`, adds them to the screen-words total and
// checks their numbers (WR-02); the walker compares `[data-visual]` text with that count. Before
// the region has mounted it renders nothing; outside a frame (MDX on its own) it renders in place.
// `scene="<dataset>/<version>/<file>"` draws a still of a published scene (`at` "end", the
// default, or "start"): loaded through loadDataRef, schema-checked before drawing (threat T-05-31),
// with its Notation legend in the frame's legend region. `scene="authored:<id>"` draws a Law
// illustration from content/scenes (08-17, D-06, ADR 0024): in place of the data credit it shows the
// muted Label "Illustration, not match data." directly above the legend, at every width.
import { lazy, type ReactNode, Suspense, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { parseScene } from "../../scene/validate.ts";
import { useDataRef } from "../data.ts";
import { useLessonFrame } from "../runtime/context.ts";
import { SceneStill, type StillAt } from "./SceneStill.tsx";

// The reveal of a tap-pitch item is the only part of `<Visual>` that grades a tap, and few screens
// use it, so it loads on demand and its grading code stays off every lesson route (08.1-01, RESEARCH
// R1; the lesson-route budget of ADR 0026).
const TapRevealStill = lazy(() =>
  import("./TapReveal.tsx").then((m) => ({ default: m.TapRevealStill })),
);

export interface VisualProps {
  /** A published scene file, `<dataset>/<version>/<file>`, or an authored Law illustration, `authored:<id>`. */
  scene?: string;
  at?: StillAt;
  /**
   * The id of a `tap-pitch` quiz item: the scene is drawn as the reveal of that item (the true pass,
   * the answer, and the learner's stored tap with the gap line when there is one).
   */
  reveal?: string;
  children?: ReactNode;
}

/** Copy for a scene whose file did not load or did not pass the scene schema. */
export const SCENE_UNAVAILABLE =
  "The scene didn’t load: the data file is missing or invalid. Run npm run data, then reload this page.";

/** The honest label of an authored scene: it is a picture of a Law, not a moment of a match (D-06). */
export const ILLUSTRATION_LABEL = "Illustration, not match data.";

/** The Label line of an authored scene; it goes directly above the scene's legend (UI-SPEC E15). */
export function IllustrationLabel() {
  return (
    <p data-illustration-label className="text-label text-ink-muted">
      {ILLUSTRATION_LABEL}
    </p>
  );
}

/** The space a scene takes while its data or its code loads. */
function SceneLoading() {
  return <div data-scene-still="loading" aria-busy="true" className="aspect-[111/74] w-full" />;
}

function SceneFromData({
  scene: ref,
  at,
  reveal,
}: {
  scene: string;
  at: StillAt;
  reveal: string | undefined;
}) {
  const frame = useLessonFrame();
  const state = useDataRef(ref);
  const legendTarget = frame?.legendTarget ?? null;
  if (state === null || state.status === "loading") return <SceneLoading />;
  const parsed = state.status === "ready" ? parseScene(state.value) : null;
  if (!parsed?.ok) {
    return (
      <p data-scene-still="error" role="alert" className="text-label">
        {SCENE_UNAVAILABLE}
      </p>
    );
  }
  const placeLegend = frame
    ? (legend: ReactNode) => (legendTarget ? createPortal(legend, legendTarget) : null)
    : undefined;
  return reveal ? (
    <Suspense fallback={<SceneLoading />}>
      <TapRevealStill scene={parsed.scene} itemId={reveal} placeLegend={placeLegend} />
    </Suspense>
  ) : (
    <SceneStill
      scene={parsed.scene}
      at={at}
      placeLegend={placeLegend}
      illustration={parsed.scene.kind === "authored" ? <IllustrationLabel /> : undefined}
    />
  );
}

export function Visual({ scene, at = "end", reveal, children }: VisualProps) {
  const frame = useLessonFrame();
  const registerVisual = frame?.registerVisual;
  // Registered while mounted, so the frame lays the screen out as a visual screen, not text-only.
  useLayoutEffect(() => registerVisual?.(), [registerVisual]);

  const content = (
    <div data-visual className="flex min-w-0 flex-col gap-4">
      {scene ? <SceneFromData scene={scene} at={at} reveal={reveal} /> : null}
      {children}
    </div>
  );
  if (!frame) return content;
  if (!frame.visualTarget) return null;
  return createPortal(content, frame.visualTarget);
}

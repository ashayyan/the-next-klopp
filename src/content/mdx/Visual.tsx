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
import { lazy, type ReactNode, Suspense, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { parseScene } from "../../scene/validate.ts";
import { useDataRef } from "../data.ts";
import { useLessonFrame } from "../runtime/context.ts";
import { useCaseStudy } from "./caseStudy.ts";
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
  /** Crop the still to a stretch of the pitch length, `<from>-<to>` in metres (08.1-11). */
  crop?: string;
  /** The law overlay of the still; the only value so far is `offside` (08.1-11). */
  law?: string;
  /** The entity the law overlay marks; required with `law`. */
  attacker?: string;
  /** A second authored still, `authored:<id>`, drawn beside the first for comparison (08.1-11). */
  compare?: string;
  /** The caption under the first still, at most six words. */
  caption?: string;
  /** The caption under the compare still, at most six words. */
  compareCaption?: string;
  children?: ReactNode;
}

/** Parse `<from>-<to>` metres into the Pitch crop object; undefined when the string is malformed. */
export function parseCrop(crop: string | undefined): { from: number; to: number } | undefined {
  if (crop === undefined) return undefined;
  const match = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(crop.trim());
  if (!match) return undefined;
  const from = Number(match[1]);
  const to = Number(match[2]);
  if (!(from < to) || from < 0 || to > 105) return undefined;
  return { from, to };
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
  crop,
  law,
  attacker,
  legend,
}: {
  scene: string;
  at: StillAt;
  reveal: string | undefined;
  crop?: { from: number; to: number };
  law?: string;
  attacker?: string;
  legend?: boolean;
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
      crop={crop}
      law={law === "offside" ? "offside" : undefined}
      attacker={attacker}
      legend={legend}
    />
  );
}

/** One still of a compare pair with its caption in a Label under it (08.1-11). */
function CaptionedStill({ children, caption }: { children: ReactNode; caption?: string }) {
  return (
    <figure data-compare-still className="m-0 flex min-w-0 flex-col gap-2">
      {children}
      {caption ? <figcaption className="text-label text-ink-muted">{caption}</figcaption> : null}
    </figure>
  );
}

/**
 * The case-study clock time of the step around this figure, or `null` outside a case study and
 * before the first scroll or button (08.1-14). The small subscriber is the only React state the
 * scroll write reaches: the still re-renders, the step tree does not.
 */
function useCaseStudyTime(): number | null {
  const cs = useCaseStudy();
  const [t, setT] = useState<number | null>(cs?.clock.t ?? null);
  useEffect(() => cs?.clock.subscribe(setT), [cs]);
  return cs ? t : null;
}

export function Visual({
  scene,
  at = "end",
  reveal,
  crop,
  law,
  attacker,
  compare,
  caption,
  compareCaption,
  children,
}: VisualProps) {
  const frame = useLessonFrame();
  const registerVisual = frame?.registerVisual;
  // Registered while mounted, so the frame lays the screen out as a visual screen, not text-only.
  useLayoutEffect(() => registerVisual?.(), [registerVisual]);
  // A case-study clock time overrides the still's named frame: scroll and the Beat buttons seek
  // the one pinned figure (ADR 0039).
  const clockTime = useCaseStudyTime();
  const effectiveAt: StillAt = clockTime ?? at;

  const cropBox = parseCrop(crop);
  const pair = compare !== undefined && scene !== undefined;
  const content = (
    <div data-visual className="flex min-w-0 flex-col gap-4">
      {scene && pair ? (
        // Side by side from 768 px, stacked below it; the two stills share the first still's legend.
        <div data-visual-compare className="grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
          <CaptionedStill caption={caption}>
            <SceneFromData
              scene={scene}
              at={effectiveAt}
              reveal={reveal}
              crop={cropBox}
              law={law}
              attacker={attacker}
            />
          </CaptionedStill>
          <CaptionedStill caption={compareCaption}>
            <SceneFromData scene={compare} at={effectiveAt} reveal={undefined} legend={false} />
          </CaptionedStill>
        </div>
      ) : scene ? (
        caption !== undefined ? (
          <CaptionedStill caption={caption}>
            <SceneFromData
              scene={scene}
              at={effectiveAt}
              reveal={reveal}
              crop={cropBox}
              law={law}
              attacker={attacker}
            />
          </CaptionedStill>
        ) : (
          <SceneFromData
            scene={scene}
            at={effectiveAt}
            reveal={reveal}
            crop={cropBox}
            law={law}
            attacker={attacker}
          />
        )
      ) : null}
      {children}
    </div>
  );
  if (!frame) return content;
  if (!frame.visualTarget) return null;
  return createPortal(content, frame.visualTarget);
}

// The reveal screen of a predict step (06-UI review fix 1): `<Visual scene="…" reveal="<itemId>" />`.
// It draws the scene at the decision with the true pass shown, the answer diamond and, when this
// browser stored a tap for the item, the learner's ring and the gap line, with the gap in words. When
// no tap is stored (a deep link to this screen, or storage that failed) it says so and draws the
// real pass alone, so the payoff of the predict step never depends on the learner's data.
// Notation follows ADR 0014: ring = your answer, diamond = the answer, one thin line = the gap.
import { type ReactNode, useEffect, useMemo, useState } from "react";
import { revealFrame } from "../../interactions/tap-pitch/context.ts";
import { describeGap, gradeTap, toleranceOf } from "../../interactions/tap-pitch/grade.ts";
import {
  AnswerKeyGlyph,
  AnswerKeyZone,
  AnswerYoursGlyph,
  GapLine,
} from "../../pitch/glyphs/AnswerGlyphs.tsx";
import type { AnswerGlyphId } from "../../pitch/glyphs/answerRegistry.ts";
import { SceneLayer } from "../../pitch/glyphs/SceneLayer.tsx";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { Legend } from "../../pitch/legend/Legend.tsx";
import { Pitch } from "../../pitch/Pitch.tsx";
import { autoOrientation } from "../../pitch/view.ts";
import { readLastTap, type TapPoint } from "../../progress/lastTap.ts";
import type { Scene } from "../../scene/schema.ts";
import type { TapPitchItem } from "../../schemas/lesson.ts";
import { tapVisitKey, useLessonFrame } from "../runtime/context.ts";
import { sceneSourceLine, useStageWidth } from "./SceneStill.tsx";

/** Said under the pitch when no tap is stored for the item. */
export const NO_TAP_LINE = "No answer is recorded for this pass, so only the real pass is shown.";

/** The legend entries of the reveal: your answer and the gap only when there is a tap to show. */
export function revealGlyphs(tap: TapPoint | null, correct: boolean): AnswerGlyphId[] {
  if (!tap) return ["answer-key"];
  return correct ? ["answer-yours", "answer-key"] : ["answer-yours", "answer-key", "gap"];
}

/** The line under the reveal pitch: the gap in words, or that nothing is recorded. */
export function revealLine(item: TapPitchItem | null, tap: TapPoint | null): string {
  if (!item || !tap) return NO_TAP_LINE;
  return describeGap(gradeTap(item, tap), item);
}

function findItem(
  quiz: readonly { id: string; type: string }[] | undefined,
  itemId: string,
): TapPitchItem | null {
  const item = quiz?.find((q) => q.id === itemId);
  return item?.type === "tap-pitch" ? (item as TapPitchItem) : null;
}

/** The learner's tap for the item: this visit's memory first, then the stored attempt. */
function useStoredTap(itemId: string): TapPoint | null {
  const frame = useLessonFrame();
  const lessonId = frame?.lesson.id;
  const remembered = frame?.visit.get(tapVisitKey(itemId)) as TapPoint | undefined;
  const [stored, setStored] = useState<TapPoint | null>(null);
  useEffect(() => {
    if (remembered || !lessonId) return;
    let live = true;
    void readLastTap(lessonId, itemId).then((tap) => {
      if (live) setStored(tap);
    });
    return () => {
      live = false;
    };
  }, [remembered, lessonId, itemId]);
  return remembered ?? stored;
}

export function TapRevealStill({
  scene,
  itemId,
  placeLegend,
}: {
  scene: Scene;
  itemId: string;
  placeLegend?: (legend: ReactNode) => ReactNode;
}) {
  const frame = useLessonFrame();
  const item = findItem(frame?.lesson.quiz, itemId);
  const tap = useStoredTap(itemId);
  const [stageRef, width] = useStageWidth(720);
  const shown = useMemo(() => revealFrame(scene, item?.atEvent), [scene, item?.atEvent]);
  const result = item && tap ? gradeTap(item, tap) : null;
  const spot = item?.answer.kind === "point" ? { x: item.answer.x, y: item.answer.y } : null;
  const legend = (
    <Legend
      scene={shown.scene}
      density={false}
      sticky={false}
      answerGlyphs={item ? revealGlyphs(tap, result?.correct ?? true) : []}
      columnsClassName="grid-cols-1 md:grid-cols-2 xl:grid-cols-1"
    />
  );
  return (
    <>
      <div
        ref={stageRef}
        data-scene-still
        data-tap-reveal={tap ? "tap" : "no-tap"}
        data-t={shown.t}
        className="flex min-w-0 flex-col gap-2"
      >
        <Pitch
          title={scene.label}
          desc={describeScene(shown.scene)}
          orientation={autoOrientation(width)}
          length={scene.pitch.length}
          width={scene.pitch.width}
        >
          <SceneLayer scene={shown.scene} t={shown.t} mode="stepped" />
          {item?.answer.kind === "zone" ? (
            <AnswerKeyZone polygon={item.answer.polygon.map(([x, y]) => ({ x, y }))} />
          ) : null}
          {tap && result && !result.correct ? <GapLine from={tap} to={result.nearest} /> : null}
          {item && spot ? (
            <AnswerKeyGlyph at={spot} kind="reveal" toleranceM={toleranceOf(item)} />
          ) : null}
          {tap ? <AnswerYoursGlyph at={tap} variant="tap" /> : null}
        </Pitch>
        {item ? (
          <p data-reveal-gap="" className="max-w-prose text-body">
            {revealLine(item, tap)}
          </p>
        ) : null}
        <p className="text-label text-ink-muted">{sceneSourceLine(scene)}</p>
      </div>
      {placeLegend ? placeLegend(legend) : legend}
    </>
  );
}

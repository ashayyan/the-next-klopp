// Every registered interaction in the gallery (RB-07, DESIGN.md §5): each one is drawn through the
// lesson runtime's own InteractionSlot, with the settings, quiz and steps of the first lesson that
// uses it, so the gallery shows exactly the chrome a learner sees. Dev only: the gallery is left out
// of the study build, so these lesson files never reach the shipped bundle through this module.
import { useId, useState } from "react";
import fxPitchAnswers from "../../../../content/_fixtures/fx-pitch-answers/lesson.json";
import fxPitchTools from "../../../../content/_fixtures/fx-pitch-tools/lesson.json";
import howTheAppWorks from "../../../../content/tracks/t00-start-here/part-a/how-the-app-works/lesson.json";
import theLessonLoop from "../../../../content/tracks/t00-start-here/part-a/the-lesson-loop/lesson.json";
import ballInAndOut from "../../../../content/tracks/t01-the-game/part-a/ball-in-and-out-of-play/lesson.json";
import pitchAreas from "../../../../content/tracks/t01-the-game/part-a/pitch-areas/lesson.json";
import pitchDimensions from "../../../../content/tracks/t01-the-game/part-a/pitch-dimensions/lesson.json";
import oneQuestionClips from "../../../../content/tracks/t04-watch-gym/part-a/one-question-clips/lesson.json";
import { InteractionSlot } from "../../../content/runtime/InteractionSlot.tsx";
import { INTERACTIONS } from "../../../interactions/registry.ts";
import type { LessonStep, QuizItem } from "../../../schemas/lesson.ts";

interface LessonSample {
  id: string;
  steps: unknown[];
  quiz?: unknown[];
}

const LESSONS: readonly LessonSample[] = [
  howTheAppWorks,
  theLessonLoop,
  ballInAndOut,
  pitchAreas,
  pitchDimensions,
  oneQuestionClips,
  fxPitchAnswers,
  fxPitchTools,
] as LessonSample[];

interface Sample {
  lesson: LessonSample;
  step: { id: string; interaction: { id: string; props: Record<string, unknown> } };
}

/** The first step in the sample lessons that uses the interaction `id`. */
export function sampleFor(id: string): Sample | undefined {
  for (const lesson of LESSONS) {
    for (const raw of lesson.steps) {
      const step = raw as Sample["step"] & { interaction?: Sample["step"]["interaction"] };
      if (step.interaction?.id === id) return { lesson, step };
    }
  }
  return undefined;
}

/** The registered interaction ids, in registry order. */
export const REGISTERED_INTERACTION_IDS: readonly string[] = INTERACTIONS.map((e) => e.id);

/**
 * A gallery demo for one registered interaction, drawn in its lesson slot. The gallery state is the
 * interaction id, so one component serves every entry.
 */
export function RegisteredInteractionDemo({ state: id }: { state: string }) {
  const headingId = useId();
  const [visit] = useState(() => new Map<string, unknown>());
  const sample = sampleFor(id);
  if (!sample) {
    return <p className="text-label">{`No sample lesson uses ${id}.`}</p>;
  }
  return (
    <div className="flex w-full min-w-0 flex-col gap-3">
      <h3 id={headingId} className="font-mono text-label text-ink-muted">
        {`${sample.lesson.id} · ${sample.step.id}`}
      </h3>
      <InteractionSlot
        interaction={sample.step.interaction}
        stepId={sample.step.id}
        headingId={headingId}
        quiz={(sample.lesson.quiz ?? []) as QuizItem[]}
        steps={sample.lesson.steps as LessonStep[]}
        forceFallback={false}
        onDone={() => {}}
        visit={visit}
      />
    </div>
  );
}

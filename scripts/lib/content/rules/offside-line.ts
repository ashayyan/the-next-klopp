// Offside-line rules (08.1-13, T-08.1-24): an offence-mode step teaches the Law only when its six
// authored variants do. The validator — not the learner — catches a variant list in the wrong
// order, an involvement repeated or missing, events that are absent or out of time order, and an
// attacker who is not in an offside position when the ball is played, all judged by the model's
// own `positionVerdict` through `caseAtEvent` so content and component never drift. Kept out of
// interactions.ts: 08.1-15 edits that file and 08.1-16 adds the judge checks here.
// Erasable TypeScript only.
import {
  type Involvement,
  judgeVerdict,
  OFFENCE_CHOICES,
  positionVerdict,
} from "../../../../src/interactions/offside-line/model.ts";
import { caseAtEvent, caseAtTime } from "../../../../src/interactions/offside-line/sceneCase.ts";
import type { Scene } from "../../../../src/scene/schema.ts";
import { parseScene } from "../../../../src/scene/validate.ts";
import { sceneFileId } from "./authored-scenes.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";
import { stepLineInSpec } from "./structure.ts";

const RULE_ID = "offside-line";

interface VariantProps {
  involvement?: unknown;
  scene?: unknown;
  ballPlayed?: unknown;
  decisive?: unknown;
}

function sceneOf(ctx: RuleContext, ref: string): Scene | null {
  const id = ref.replace(/^authored:/, "");
  const input = (ctx.authoredScenes ?? []).find((s) => sceneFileId(s.file) === id);
  if (!input || input.json === null) return null;
  const parsed = parseScene(input.json);
  return parsed.ok ? parsed.scene : null;
}

/** Every problem of one offence-mode step, in plain words, in a fixed order. */
export function offenceStepProblems(
  props: { attacker?: unknown; variants?: unknown },
  ctx: RuleContext,
): string[] {
  const problems: string[] = [];
  const variants = Array.isArray(props.variants) ? (props.variants as VariantProps[]) : [];
  const order = OFFENCE_CHOICES.map((c) => c.involvement);
  const seen = variants.map((v) => String(v.involvement));
  if (variants.length !== order.length) {
    problems.push(
      `names ${variants.length} variants; the offence step needs the six choices, one per involvement`,
    );
  } else if (new Set(seen).size !== seen.length) {
    problems.push("repeats an involvement; each of the six choices loads its own authored variant");
  } else if (seen.some((s, i) => s !== order[i])) {
    problems.push(`orders its variants ${seen.join(", ")}; the choices follow ${order.join(", ")}`);
  }
  if (typeof props.attacker !== "string") {
    problems.push("names no attacker; offence mode judges the positions of one named attacker");
  }
  for (const variant of variants) {
    const label = String(variant.involvement);
    if (typeof variant.ballPlayed !== "string" || typeof variant.decisive !== "string") {
      problems.push(`variant “${label}” lacks its ballPlayed or decisive event id`);
      continue;
    }
    if (typeof variant.scene !== "string") {
      problems.push(`variant “${label}” names no scene`);
      continue;
    }
    const scene = sceneOf(ctx, variant.scene);
    if (!scene) {
      // A missing or invalid scene file is the authored-scenes rule's issue, not this one's.
      continue;
    }
    const ballPlayed = scene.events.find((e) => e.id === variant.ballPlayed);
    const decisive = scene.events.find((e) => e.id === variant.decisive);
    if (!ballPlayed || !decisive) {
      problems.push(
        `variant “${label}” names events the scene does not have (ballPlayed “${variant.ballPlayed}”, decisive “${variant.decisive}”)`,
      );
      continue;
    }
    if (decisive.t <= ballPlayed.t) {
      problems.push(
        `variant “${label}” decides at ${decisive.t}s, before the ball is played at ${ballPlayed.t}s; the read-out must wait`,
      );
    }
    if (typeof props.attacker === "string") {
      const input = caseAtEvent(scene, props.attacker, variant.ballPlayed as string);
      if (!input || positionVerdict(input) !== "offside-position") {
        problems.push(
          `variant “${label}”: the attacker is not in an offside position when the ball is played`,
        );
      }
    }
  }
  return problems;
}

interface FrameProps {
  itemId?: unknown;
  scene?: unknown;
  t?: unknown;
  then?: unknown;
  description?: unknown;
  involvement?: unknown;
}

interface QuizLike {
  id?: unknown;
  type?: unknown;
  options?: unknown;
  answer?: unknown;
}

const JUDGE_IDS = ["onside", "offside-position-only", "offside-offence"] as const;
const JUDGE_LABELS = ["Onside", "Offside position only", "Offside offence"] as const;
const VERDICT_WORD = /\b(?:onside|offside|offence|offenses?)\b/i;

function words(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/**
 * Every problem of one judge-mode step. The frame answers are never trusted from the lesson:
 * the model recomputes them from the authored scene at the frozen time, and a quiz item that
 * disagrees is a content error (T-08.1-24).
 */
export function judgeStepProblems(
  props: { attacker?: unknown; frames?: unknown },
  quiz: readonly QuizLike[],
  ctx: RuleContext,
): string[] {
  const problems: string[] = [];
  const frames = Array.isArray(props.frames) ? (props.frames as FrameProps[]) : [];
  if (frames.length !== 4) {
    problems.push(`names ${frames.length} frames; the assessment judges exactly four frames`);
  }
  if (typeof props.attacker !== "string") {
    problems.push("names no attacker; judge mode judges the positions of one named attacker");
  }
  const itemIds = frames.map((frame) => String(frame.itemId));
  if (new Set(itemIds).size !== itemIds.length) {
    problems.push("repeats a frame itemId; each frame is its own review item");
  }

  frames.forEach((frame, index) => {
    const label = typeof frame.itemId === "string" ? frame.itemId : `frame ${index + 1}`;
    if (typeof frame.then !== "string" || words(frame.then) > 12) {
      problems.push(`frame “${label}”: the Then caption is missing or longer than 12 words`);
    }
    if (typeof frame.description !== "string" || words(frame.description) > 40) {
      problems.push(
        `frame “${label}”: the Text-version description is missing or longer than 40 words`,
      );
    } else if (VERDICT_WORD.test(frame.description)) {
      problems.push(`frame “${label}”: the Text-version description uses a verdict word`);
    }

    const item = quiz.find((q) => q.id === frame.itemId);
    if (!item) {
      problems.push(`frame “${label}” has no quiz item of the same id`);
    } else {
      if (item.type !== "choice") problems.push(`frame “${label}” is not an ordinary choice item`);
      const options = Array.isArray(item.options) ? item.options : [];
      const ids = options.map((o) => String((o as { id?: unknown }).id));
      const labels = options.map((o) => String((o as { label?: unknown }).label));
      if (
        ids.length !== 3 ||
        ids.some((id, i) => id !== JUDGE_IDS[i]) ||
        labels.some((text, i) => text !== JUDGE_LABELS[i])
      ) {
        problems.push(
          `frame “${label}”: the answers must be “Onside”, “Offside position only”, “Offside offence”, in that order`,
        );
      }
    }

    if (typeof frame.scene !== "string" || typeof frame.t !== "number") {
      problems.push(`frame “${label}” names no scene or no frozen time`);
      return;
    }
    const frozenT = frame.t;
    const scene = sceneOf(ctx, frame.scene);
    if (!scene) {
      problems.push(`frame “${label}” names a scene that does not exist or does not parse`);
      return;
    }
    const times = scene.frames.map((item) => item.t);
    const firstT = times[0] ?? 0;
    const lastT = times.at(-1) ?? firstT;
    if (frozenT < firstT || frozenT > lastT) {
      problems.push(`frame “${label}” freezes outside the scene’s frame times`);
    }
    const ballPlayed = scene.events.find((event) => event.id === "ball-played");
    if (!ballPlayed || ballPlayed.t !== frozenT) {
      problems.push(`frame “${label}” is not frozen when the ball is played`);
    }
    const next = scene.events.find(
      (event) => event.t >= frozenT && ["pass", "carry", "shot"].includes(event.type),
    );
    if (!next) {
      problems.push(
        `frame “${label}” has no pass, carry or shot glyph at or after the frozen time`,
      );
    }
    if (typeof props.attacker === "string" && typeof frame.involvement === "string") {
      const input = caseAtTime(scene, props.attacker, frozenT);
      if (!input) {
        problems.push(`frame “${label}”: the scene cannot answer the Law case at the frozen time`);
      } else {
        const expected = judgeVerdict(positionVerdict(input), frame.involvement as Involvement);
        if (item && item.answer !== expected) {
          problems.push(
            `frame “${label}”: the choice item answer “${String(item.answer)}” disagrees with the model verdict “${expected}”`,
          );
        }
      }
    }
  });
  return problems;
}

function runLesson(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const spec = lesson.spec;
  if (!spec) return [];
  const issues: Issue[] = [];
  spec.steps.forEach((step, index) => {
    if (step.interaction?.id !== "offside-line") return;
    const props = step.interaction.props as {
      mode?: unknown;
      attacker?: unknown;
      variants?: unknown;
      frames?: unknown;
    };
    if (props.mode !== "offence" && props.mode !== "judge") return;
    const problems =
      props.mode === "offence"
        ? offenceStepProblems(props, ctx)
        : judgeStepProblems(props, spec.quiz, ctx);
    for (const problem of problems) {
      issues.push({
        file: lesson.specPath,
        line: stepLineInSpec(lesson.specText, step.id ?? String(index)),
        ruleId: RULE_ID,
        message: `Step “${step.id}”: ${problem}.`,
      });
    }
  });
  return issues;
}

export const offsideLineRules: readonly RuleEntry[] = [{ id: RULE_ID, run: runLesson }];

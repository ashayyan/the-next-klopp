// Offside-line rules (08.1-13, T-08.1-24): an offence-mode step teaches the Law only when its six
// authored variants do. The validator — not the learner — catches a variant list in the wrong
// order, an involvement repeated or missing, events that are absent or out of time order, and an
// attacker who is not in an offside position when the ball is played, all judged by the model's
// own `positionVerdict` through `caseAtEvent` so content and component never drift. Kept out of
// interactions.ts: 08.1-15 edits that file and 08.1-16 adds the judge checks here.
// Erasable TypeScript only.
import {
  OFFENCE_CHOICES,
  positionVerdict,
} from "../../../../src/interactions/offside-line/model.ts";
import { caseAtEvent } from "../../../../src/interactions/offside-line/sceneCase.ts";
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
    };
    if (props.mode !== "offence") return;
    for (const problem of offenceStepProblems(props, ctx)) {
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

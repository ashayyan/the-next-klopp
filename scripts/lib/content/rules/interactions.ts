// Interaction rules (CONT-02, CONT-03): every step's interaction id is registered, its props pass the
// registry's Zod schema (src/interactions/schemas.ts, loaded without the UI) and the 05-UI-SPEC word
// limits, and a quiz-choice step names an item that is in quiz[]. Issues point at the step's line
// in lesson.json. Erasable TypeScript only.
import { itemIdsOf } from "../../../../src/content/itemIds.ts";
import {
  isZoneItem,
  startsSolved,
  startsSolvedZones,
} from "../../../../src/interactions/arrange-shape/grade.ts";
import { firstIssue } from "../../../../src/interactions/schemas.ts";
import { allCells } from "../../../../src/interactions/tap-pitch/cells.ts";
import {
  gradeCell,
  gradeZone,
  insidePolygon,
} from "../../../../src/interactions/tap-pitch/grade.ts";
import { CAPTION_MAX_WORDS, longestCaption } from "../../../../src/scene/playback/caption.ts";
import { parseScene } from "../../../../src/scene/validate.ts";
import type {
  LessonSpec,
  LessonStep,
  QuizItem,
  ScenePhase,
} from "../../../../src/schemas/lesson.ts";
import { LESSON_STAGES } from "../../../../src/schemas/lesson.ts";
import { countWords } from "../../words.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";
import { stepLineInSpec } from "./structure.ts";

/** 05-UI-SPEC "Typography": quiz and reveal copy limits, in words. */
export const LIMITS = {
  question: 25,
  option: 12,
  explanation: 30,
  orderItem: 10,
  orderMin: 3,
  orderMax: 8,
  loopLine: 20,
  pitchSizePrompt: 25,
} as const;

function over(what: string, text: string, limit: number): string | null {
  const n = countWords(text);
  return n > limit ? `${what} has ${n} words; the limit is ${limit}` : null;
}

/** The first quiz copy over its limit (question, then each option, then the explanation). */
export function quizWordIssue(item: QuizItem): string | null {
  return (
    over(`the question of quiz item “${item.id}”`, item.question, LIMITS.question) ??
    (item.type === "choice"
      ? item.options
          .map((o) => over(`option “${o.id}” of quiz item “${item.id}”`, o.label, LIMITS.option))
          .find((m) => m !== null)
      : null) ??
    over(`the explanation of quiz item “${item.id}”`, item.explanation, LIMITS.explanation)
  );
}

interface PredictLike {
  phase: "predict";
  question: string;
  options: { id: string; label: string }[];
  revealText: string;
}

/** The predict screen follows the quiz limits; the reveal text takes the explanation limit. */
export function predictWordIssue(p: PredictLike): string | null {
  return (
    over("the question", p.question, LIMITS.question) ??
    p.options.map((o) => over(`option “${o.id}”`, o.label, LIMITS.option)).find((m) => m) ??
    over("revealText", p.revealText, LIMITS.explanation)
  );
}

/** order-sequence (05-12, 07-17): 3 to 8 items, each at most 10 words. */
export function orderSequenceWordIssue(p: {
  items: { id: string; label: string }[];
}): string | null {
  const n = p.items.length;
  if (n < LIMITS.orderMin || n > LIMITS.orderMax) {
    return `items has ${n} entries; an order task takes ${LIMITS.orderMin} to ${LIMITS.orderMax}`;
  }
  return (
    p.items.map((i) => over(`item “${i.id}”`, i.label, LIMITS.orderItem)).find((m) => m) ?? null
  );
}

/**
 * loop-steps (07-17): one entry per Lesson Loop stage, in the runtime's order, each line at most 20
 * words (UI-SPEC E4 long-text). The stepIds are checked against the source lesson by stages.test.ts.
 */
export function loopStepsIssue(p: { stages: { stage: string; line: string }[] }): string | null {
  const wrong = p.stages.findIndex((entry, i) => entry.stage !== LESSON_STAGES[i]);
  if (wrong !== -1) {
    return `stages[${wrong}] is “${p.stages[wrong]?.stage}”, but the Lesson Loop order is ${LESSON_STAGES.join(", ")}`;
  }
  return (
    p.stages
      .map((entry) => over(`the line of stage “${entry.stage}”`, entry.line, LIMITS.loopLine))
      .find((m) => m !== null) ?? null
  );
}

interface LoopStepsRefs {
  source: string;
  scene?: string;
  stages: { stage: string; stepId: string }[];
}

/**
 * The references of a `loop-steps` step (WR-C-08): `source` is a lesson of this build, each `stepId` is a
 * step of it with the same stage, and `scene` is a data ref this step lists. A dangling one would only
 * fail on the learner's screen.
 */
export function loopStepsRefIssue(
  step: LessonStep,
  p: LoopStepsRefs,
  lessons: readonly LessonInput[],
): string | null {
  const source = lessons.find((l) => l.spec?.id === p.source)?.spec;
  if (!source) return `source “${p.source}” is not a lesson of this build`;
  for (const entry of p.stages) {
    const target = source.steps.find((s) => s.id === entry.stepId);
    if (!target) {
      return `stage “${entry.stage}” names step “${entry.stepId}”, which is not a step of “${p.source}”`;
    }
    if (target.stage !== entry.stage) {
      return `stage “${entry.stage}” names step “${entry.stepId}”, which is a “${target.stage}” screen of “${p.source}”`;
    }
  }
  if (p.scene !== undefined && !(step.dataRefs ?? []).includes(p.scene)) {
    return `scene “${p.scene}” is not in the dataRefs of step “${step.id}”`;
  }
  return null;
}

/** A reveal step reads the guess of `from`, which must be the predict step right before it. */
function revealFromIssue(spec: LessonSpec, index: number, from: string): string | null {
  const previous = spec.steps[index - 1];
  const props = previous?.interaction?.props as { phase?: unknown } | undefined;
  if (
    previous?.id === from &&
    previous.interaction?.id === "predict-then-reveal" &&
    props?.phase === "predict"
  ) {
    return null;
  }
  const before = previous ? `“${previous.id}”` : "none";
  return `from is “${from}”, but it must name the predict step right before it (the step before is ${before})`;
}

/**
 * The caption rules of a scene's phases (D-43, D-45): every phase starts at an event the scene has,
 * and no caption the phases can make over the events shown is longer than 20 words. The scene is the
 * published file the data ref names, read by the validator's loader; a scene that is not loaded
 * leaves nothing to check here (the data rule reports a ref that does not resolve). `shown` limits
 * a paused context scene to the events before the decision.
 */
export function captionIssue(
  phases: readonly ScenePhase[] | undefined,
  sceneRef: string | undefined,
  ctx: RuleContext,
  shown?: number,
): string | null {
  if (!phases || phases.length === 0 || sceneRef === undefined) return null;
  const parsed = parseScene(ctx.scenes?.[sceneRef]);
  if (!parsed.ok) return null;
  const count = parsed.scene.events.length;
  const outside = phases.find((ph) => ph.fromEvent >= count);
  if (outside) {
    return `phase “${outside.name}” starts at event ${outside.fromEvent}, but the scene has ${count} events (0 to ${count - 1}). Use an event the scene has`;
  }
  const events = shown === undefined ? parsed.scene.events : parsed.scene.events.slice(0, shown);
  const longest = longestCaption({ ...parsed.scene, events }, phases);
  if (longest.words > CAPTION_MAX_WORDS) {
    return `the caption “${longest.text}” has ${longest.words} words; the limit is ${CAPTION_MAX_WORDS}. Shorten the phase name`;
  }
  return null;
}

/** Copy checks that need the lesson around the props: quiz items, reveal order, captions. */
function contextIssue(
  spec: LessonSpec,
  index: number,
  step: LessonStep,
  props: unknown,
  ctx: RuleContext,
): string | null {
  const id = step.interaction?.id;
  if (id === "quiz-choice" || id === "tap-pitch" || id === "arrange-shape") {
    const item = spec.quiz.find((q) => q.id === (props as { itemId: string }).itemId);
    if (!item) return null;
    const words = quizWordIssue(item);
    if (words !== null || item.type === "choice") return words;
    return captionIssue(item.phases, item.scene, ctx, item.atEvent);
  }
  if (id === "scene-playback") {
    const p = props as { scene: string; phases?: ScenePhase[] };
    const phases = p.phases ?? [];
    if (phases.some((ph, i) => i > 0 && ph.fromEvent <= (phases[i - 1]?.fromEvent ?? -1))) {
      return "scene phases do not rise by fromEvent. Order them by the event each starts at";
    }
    return captionIssue(p.phases, p.scene, ctx);
  }
  if (id === "predict-then-reveal") {
    const p = props as PredictLike | { phase: "reveal"; from: string };
    return p.phase === "predict" ? predictWordIssue(p) : revealFromIssue(spec, index, p.from);
  }
  if (id === "order-sequence") {
    return orderSequenceWordIssue(props as { items: { id: string; label: string }[] });
  }
  if (id === "loop-steps") {
    return (
      loopStepsIssue(props as { stages: { stage: string; line: string }[] }) ??
      loopStepsRefIssue(step, props as LoopStepsRefs, ctx.lessons)
    );
  }
  if (id === "pitch-size" || id === "pitch-explorer" || id === "offside-line") {
    const p = props as { prompt?: string };
    return p.prompt === undefined ? null : over("prompt", p.prompt, LIMITS.pitchSizePrompt);
  }
  return null;
}

type Check = (
  lesson: LessonInput,
  spec: LessonSpec,
  index: number,
  step: LessonStep & { interaction: NonNullable<LessonStep["interaction"]> },
  ctx: RuleContext,
) => string | null;

function perStep(ruleId: string, check: Check) {
  return (lesson: LessonInput, ctx: RuleContext): Issue[] => {
    const spec = lesson.spec;
    if (!spec) return [];
    const issues: Issue[] = [];
    spec.steps.forEach((step, index) => {
      if (!step.interaction) return;
      const message = check(lesson, spec, index, { ...step, interaction: step.interaction }, ctx);
      if (message === null) return;
      issues.push({
        file: lesson.specPath,
        line: stepLineInSpec(lesson.specText, step.id),
        ruleId,
        message,
      });
    });
    return issues;
  };
}

const unknownId: Check = (_lesson, _spec, _index, step, ctx) => {
  const id = step.interaction.id;
  if (Object.hasOwn(ctx.interactions, id)) return null;
  return `Step “${step.id}” uses interaction “${id}”, which is not registered. Add it to src/interactions/registry.ts or fix the id in lesson.json.`;
};

const props: Check = (_lesson, spec, index, step, ctx) => {
  const id = step.interaction.id;
  if (!Object.hasOwn(ctx.interactions, id)) return null;
  const schema = ctx.interactions[id];
  if (!schema) return null;
  const parsed = schema.safeParse(step.interaction.props);
  const issue = parsed.success
    ? contextIssue(spec, index, step, parsed.data, ctx)
    : firstIssue(parsed.error).replace(/\.$/, "");
  if (issue === null) return null;
  return `The settings for “${id}” in step “${step.id}” don’t match its schema: ${issue}. Fix the props in lesson.json.`;
};

/** The quiz item type each interaction that names one or more items needs. */
const ITEM_TYPE_OF: Readonly<Record<string, QuizItem["type"]>> = {
  "quiz-choice": "choice",
  "tap-pitch": "tap-pitch",
  "arrange-shape": "arrange-shape",
  "offside-line": "choice",
};

/**
 * The quiz items a step names, empty when its interaction does not name one. A registered
 * interaction is read through its props schema when the parse succeeds; otherwise the raw props
 * are still read through itemIdsOf so a malformed extra field cannot hide a missing quiz item.
 */
function namedItemIds(step: LessonStep, ctx: RuleContext): string[] {
  const id = step.interaction?.id;
  if (id === undefined || !Object.hasOwn(ITEM_TYPE_OF, id)) return [];
  const schema = ctx.interactions[id];
  if (schema) {
    const parsed = schema.safeParse(step.interaction?.props);
    if (parsed.success) {
      return itemIdsOf({
        interaction: { id, props: parsed.data as Record<string, unknown> },
      });
    }
  }
  return step.interaction ? itemIdsOf(step) : [];
}

const quizRef: Check = (_lesson, spec, _index, step, ctx) => {
  for (const itemId of namedItemIds(step, ctx)) {
    const item = spec.quiz.find((q) => q.id === itemId);
    if (!item) {
      return `Step “${step.id}” asks quiz item “${itemId}”, which is not in quiz[]. Add the item or fix the id.`;
    }
    const needed = ITEM_TYPE_OF[step.interaction.id];
    if (item.type !== needed) {
      return `Step “${step.id}” asks quiz item “${itemId}” of type “${item.type}”, but ${step.interaction.id} needs a ${needed} item. Fix the item type or the interaction.`;
    }
  }
  return null;
};

/** 1-based line of the first `"value"` at or after the `"quiz"` key of lesson.json; 1 if absent. */
function quizLine(specText: string, value: string): number {
  const lines = specText.replace(/\r\n/g, "\n").split("\n");
  const start = Math.max(
    0,
    lines.findIndex((l) => l.includes('"quiz"')),
  );
  const needle = JSON.stringify(value);
  for (let i = start; i < lines.length; i += 1) {
    if (lines[i]?.includes(needle)) return i + 1;
  }
  return 1;
}

/** First repeated value of a list, or undefined. */
const firstRepeat = (values: readonly string[]) => values.find((v, i) => values.indexOf(v) !== i);

/**
 * The rules JSON Schema cannot state for the pitch item types (D-19): one target per player,
 * unique ids, shape lines that join existing players, scene phases that rise by `fromEvent`.
 */
function pitchItemIssues(item: Exclude<QuizItem, { type: "choice" }>, ctx: RuleContext): string[] {
  const out: string[] = [];
  if (item.type === "arrange-shape") {
    if (item.targets.length !== item.players.length) {
      out.push(
        `Quiz item “${item.id}” has ${item.players.length} players but ${item.targets.length} targets. Give every player one target.`,
      );
    }
    const ids = item.players.map((q) => q.id);
    const repeated = firstRepeat(ids);
    if (repeated !== undefined) {
      out.push(
        `Quiz item “${item.id}” has player id “${repeated}” twice. Give every player its own id.`,
      );
    }
    // Zone membership decides a zone item (08.1-15); point targets keep their meaning elsewhere.
    const solved =
      item.targets.length === item.players.length &&
      (isZoneItem(item) ? startsSolvedZones(item) : startsSolved(item));
    if (solved) {
      out.push(
        `Quiz item “${item.id}” starts with every player already on a spot. Move the start positions so the shape has to be made.`,
      );
    }
    const zonedPlayers = item.players.filter((p) => p.zone);
    if (zonedPlayers.length > 0 && !item.zones) {
      out.push(
        `Quiz item “${item.id}” marks players with zones but has no zones list. Add the zones the players name.`,
      );
    }
    if (item.zones && zonedPlayers.length > 0) {
      const zones = item.zones;
      const noZone = item.players.find((p) => !p.zone);
      if (noZone) {
        out.push(
          `Quiz item “${item.id}” player “${noZone.id}” names no zone while the others do. Give every player its zone.`,
        );
      }
      const unknown = item.players.find((p) => p.zone && !zones.some((z) => z.id === p.zone));
      if (unknown) {
        out.push(
          `Quiz item “${item.id}” player “${unknown.id}” names zone “${unknown.zone}”, which is not in the zones list. Use a zone id from the list.`,
        );
      }
      const repeatedLabel = firstRepeat(zones.map((z) => z.label));
      if (repeatedLabel !== undefined) {
        out.push(
          `Quiz item “${item.id}” has zone label “${repeatedLabel}” twice. Give every zone its own label.`,
        );
      }
      item.players.forEach((p, i) => {
        const zone = zones.find((z) => z.id === p.zone);
        const target = item.targets[i];
        if (zone && target) {
          const polygon = zone.polygon.map(([x, y]) => ({ x, y }));
          if (!insidePolygon({ x: target.x, y: target.y }, polygon)) {
            out.push(
              `Quiz item “${item.id}” target ${i + 1} stands outside the zone of player “${p.id}”. Move the target inside the zone it reveals.`,
            );
          }
        }
      });
    }
    for (const [from, to] of item.shapeLines ?? []) {
      const unknown = [from, to].find((id) => !ids.includes(id));
      if (unknown !== undefined) {
        out.push(
          `Quiz item “${item.id}” draws a shape line to “${unknown}”, who is not one of its players. Use player ids.`,
        );
        break;
      }
    }
  } else {
    if (item.zones) {
      const repeated = firstRepeat(item.zones.map((z) => z.id));
      if (repeated !== undefined) {
        out.push(
          `Quiz item “${item.id}” has zone id “${repeated}” twice. Give every zone its own id.`,
        );
      }
    }
    // The text version is the zone list when zones[] is named, else the 6 x 4 grid: it must hold a right answer (WR-B01).
    const reachable = item.zones
      ? item.zones.some((z) => gradeZone(item, z.id)?.correct === true)
      : allCells().some((cell) => gradeCell(item, cell).correct);
    if (!reachable) {
      out.push(
        `Quiz item “${item.id}”: no grid cell or zone of the text version can be correct. Enlarge the zone or add a zone that holds the spot.`,
      );
    }
  }
  // atEvent pauses the context scene before the decision: it needs a scene with that event (WR-B02).
  if (item.atEvent !== undefined) {
    if (item.scene === undefined) {
      out.push(
        `Quiz item “${item.id}” has atEvent but no scene. Name the scene it pauses, or remove atEvent.`,
      );
    } else {
      const parsed = parseScene(ctx.scenes?.[item.scene]);
      const count = parsed.ok ? parsed.scene.events.length : null;
      if (count !== null && item.atEvent >= count) {
        out.push(
          `Quiz item “${item.id}” pauses at event ${item.atEvent}, but the scene has ${count} events (0 to ${count - 1}). Use an event the scene has.`,
        );
      }
    }
  }
  const phases = item.phases ?? [];
  if (phases.some((ph, i) => i > 0 && ph.fromEvent <= (phases[i - 1]?.fromEvent ?? -1))) {
    out.push(
      `Quiz item “${item.id}” has scene phases that do not rise by fromEvent. Order them by the event each starts at.`,
    );
  }
  return out;
}

/**
 * Every quiz[] item, asked by a step or not (WR-05): option ids are unique, the answer is one of
 * them, and the copy keeps the word limits (pitch items: pitchItemIssues). The schema leaves these to the validator (its
 * `$comment`). Word limits of an item a quiz-choice or tap-pitch step asks are interaction-props' to report.
 */
function quizItem(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const spec = lesson.spec;
  if (!spec) return [];
  const asked = new Set<string>();
  for (const step of spec.steps) {
    // The item words of asked items are the owning interaction rule's to report (contextIssue
    // for the single-item interactions; offside-line's own checks when 08.1-10 registers it).
    for (const itemId of itemIdsOf(step)) asked.add(itemId);
  }
  const issues: Issue[] = [];
  for (const item of spec.quiz) {
    const add = (message: string) =>
      issues.push({
        file: lesson.specPath,
        line: quizLine(lesson.specText, item.id),
        ruleId: "quiz-item",
        message,
      });
    if (item.type === "choice") {
      const ids = item.options.map((o) => o.id);
      const repeated = ids.find((id, i) => ids.indexOf(id) !== i);
      if (repeated !== undefined) {
        add(
          `Quiz item “${item.id}” has option id “${repeated}” twice. Give every option its own id.`,
        );
      }
      if (!ids.includes(item.answer)) {
        add(
          `The answer “${item.answer}” of quiz item “${item.id}” is not one of its option ids (${ids.join(", ")}). Set answer to the id of the correct option.`,
        );
      }
    } else {
      for (const message of pitchItemIssues(item, ctx)) add(message);
    }
    const words = asked.has(item.id) ? null : quizWordIssue(item);
    if (words !== null) add(`In lesson.json, ${words}. Shorten it.`);
  }
  return issues;
}

export const interactionsRules: readonly RuleEntry[] = [
  { id: "quiz-item", run: quizItem },
  { id: "interaction-unknown", run: perStep("interaction-unknown", unknownId) },
  { id: "interaction-props", run: perStep("interaction-props", props) },
  { id: "quiz-ref", run: perStep("quiz-ref", quizRef) },
];

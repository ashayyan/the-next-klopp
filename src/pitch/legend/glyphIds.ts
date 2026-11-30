// Pure legend id set and scene description. No React and no DOM, so tests and the server render
// can call them. The legend and the accessible description are derived from scene data, never
// authored by hand, so what the legend lists is what the pitch draws.
import type { Scene } from "../../scene/schema.ts";
import type { AnswerGlyphId } from "../glyphs/answerRegistry.ts";
import type { BoardGlyphId } from "../glyphs/boardRegistry.ts";
import type { LawGlyphId } from "../glyphs/lawRegistry.ts";
import { GLYPH_IDS, type GlyphId } from "../glyphs/registry.ts";
import type { SizeGlyphId } from "../glyphs/sizeRegistry.ts";

/**
 * Every id the legend can list that does not come from scene data: the answer notation (ADR 0014),
 * the size and measure notation (ADR 0016, ADR 0023). Each has its own registry and its own legend
 * word; a word is never shared between two ids.
 */
export type NotationGlyphId = AnswerGlyphId | SizeGlyphId | LawGlyphId | BoardGlyphId;

/**
 * The four glyphs ADR 0023 adds, each with its own legend word: `dimension` (Measurement, in the
 * size registry), `offside-line` (Offside line) and `arm-zone` (Arms and hands: never count), both
 * in the law registry, and `start-ghost` (Start spot) in the board registry.
 */
export const ADR_0023_GLYPH_IDS = [
  "dimension",
  "offside-line",
  "arm-zone",
  "start-ghost",
] as const satisfies readonly NotationGlyphId[];

/**
 * Glyph ids a scene can draw over its whole duration (all entities, events and annotations, not one
 * instant), in registry order. `density` is included only when the Canvas layer is on and the scene
 * has events.
 */
export function glyphIdsForScene(scene: Scene, options: { density: boolean }): GlyphId[] {
  const present = new Set<GlyphId>();
  const sideOf = new Map(scene.teams.map((t) => [t.id, t.side]));

  for (const entity of scene.entities) {
    if (entity.type === "ball") {
      present.add("ball");
      continue;
    }
    const side = (entity.team ? sideOf.get(entity.team) : undefined) ?? "a";
    present.add(`${entity.type === "goalkeeper" ? "goalkeeper" : "player"}-${side}`);
  }
  for (const event of scene.events) present.add(event.type);
  for (const annotation of scene.annotations) {
    switch (annotation.type) {
      case "note":
        present.add("annotation");
        break;
      case "sequence":
        present.add("sequence-badge");
        break;
      default:
        present.add(annotation.type);
    }
  }
  if (options.density && scene.events.length > 0) present.add("density");

  return GLYPH_IDS.filter((id) => present.has(id));
}

/** What a disc shows, as the legend names it. */
export type DiscText = "shirt number" | "position code" | "player initials" | "short label";

const DISC_TEXT_ORDER: readonly DiscText[] = [
  "shirt number",
  "position code",
  "player initials",
  "short label",
];

/**
 * What the outfield discs of one team side carry, read from the scene data the disc text comes
 * from (playerText: the number, else the label): a number is a shirt number; a label on an entity
 * with a role is a position code (CB for Centre-back); a label on a named entity without a role is
 * the player's initials (the Wyscout recipe writes EM for Eliaquim Mangala); any other label is a
 * short label. Kinds come back in a fixed order, without repeats; empty when no disc has text.
 */
export function discTextKinds(scene: Scene, side: "a" | "b"): DiscText[] {
  const sideOf = new Map(scene.teams.map((t) => [t.id, t.side]));
  const kinds = new Set<DiscText>();
  for (const entity of scene.entities) {
    if (entity.type !== "player") continue;
    if (((entity.team ? sideOf.get(entity.team) : undefined) ?? "a") !== side) continue;
    if (entity.number !== undefined) kinds.add("shirt number");
    else if (entity.label === undefined) continue;
    else if (entity.role !== undefined) kinds.add("position code");
    else if (entity.name !== undefined) kinds.add("player initials");
    else kinds.add("short label");
  }
  return DISC_TEXT_ORDER.filter((k) => kinds.has(k));
}

/**
 * The disc text a legend swatch should show for a player or goalkeeper glyph id: the text of the
 * first disc of that kind and side in the scene that carries any (the number, else the label, the
 * same rule as playerText), so the swatch reads "LS" when the pitch shows initials and "7" only
 * for shirt numbers (DESIGN.md section 4). Null when the scene draws those discs without text;
 * undefined for other ids or with no scene (the swatch keeps its default).
 */
export function sampleDiscText(scene: Scene | null, id: GlyphId): string | null | undefined {
  if (!scene) return undefined;
  const match = /^(player|goalkeeper)-(a|b)$/.exec(id);
  if (!match) return undefined;
  const [, type, side] = match;
  const sideOf = new Map(scene.teams.map((t) => [t.id, t.side]));
  for (const entity of scene.entities) {
    if (entity.type !== type) continue;
    if (((entity.team ? sideOf.get(entity.team) : undefined) ?? "a") !== side) continue;
    if (entity.number !== undefined) return String(entity.number);
    if (entity.label !== undefined) return entity.label;
  }
  return null;
}

/**
 * Fills the `{disc-text}` slot of a registry description from the scene: "Filled disc with
 * {disc-text}." reads "Filled disc with position code." on the City shapes and "Filled disc with
 * shirt number." when no scene is given. A side whose discs carry no text drops the clause.
 */
export function describeDiscText(description: string, scene: Scene | null, side: "a" | "b") {
  if (!description.includes("{disc-text}")) return description;
  const kinds = scene ? discTextKinds(scene, side) : ["shirt number"];
  if (kinds.length === 0) return description.replace(/ and \{disc-text\}| with \{disc-text\}/, "");
  return description.replace("{disc-text}", kinds.join(" or "));
}

function count(n: number, one: string, many: string): string | null {
  if (n === 0) return null;
  return `${n} ${n === 1 ? one : many}`;
}

/**
 * Text alternative for the pitch, such as "22 players, 1 ball, 6 passes, 2 carries, 1 shot.",
 * followed by every note in full (notes are truncated to 40 characters on the pitch).
 */
export function describeScene(scene: Scene): string {
  const countOf = (type: string) => scene.events.filter((e) => e.type === type).length;
  const annotationsOf = (type: string) => scene.annotations.filter((a) => a.type === type).length;
  const parts = [
    count(
      scene.entities.filter((e) => e.type === "player" || e.type === "goalkeeper").length,
      "player",
      "players",
    ),
    count(scene.entities.filter((e) => e.type === "ball").length, "ball", "balls"),
    count(countOf("pass"), "pass", "passes"),
    count(countOf("carry"), "carry", "carries"),
    count(countOf("run"), "run without the ball", "runs without the ball"),
    count(countOf("shot"), "shot", "shots"),
    count(countOf("pressure"), "pressure", "pressures"),
    count(annotationsOf("zone"), "zone", "zones"),
    count(annotationsOf("shape"), "shape line", "shape lines"),
    count(annotationsOf("highlight"), "highlight", "highlights"),
    count(annotationsOf("note"), "note", "notes"),
    count(annotationsOf("point"), "point", "points"),
  ].filter((p): p is string => p !== null);

  let text = parts.length > 0 ? `${parts.join(", ")}.` : "Nothing is drawn on this pitch.";
  for (const annotation of scene.annotations) {
    if (annotation.type === "note") text += ` Note: ${annotation.text}`;
  }
  if (scene.events.some((e) => e.type === "shot" && e.endApprox)) {
    text += " The shot has an approximate end point.";
  }
  return text;
}

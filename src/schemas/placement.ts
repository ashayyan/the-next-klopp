// Placement contract (T0-02, D-25): a hand-written Zod 4 mirror of schemas/placement.schema.json.
// content/placement/placement.json holds the 24 single-response questions of the placement
// diagnostic in 4 parts, plus the PFSA course list of D-26 (names only). Item ids and part ids are
// frozen once placement ships: a learner's stored attempts and exports key on them. The exact
// counts (4 parts, 6 items each, 3 options, 3 concepts with 2 items per part), the registry check
// on `sources`, the concept-map check on `concept` and the word limits are validator rules
// (scripts/lib/content/rules/placement.ts), not schema bounds, so the terminal copy can explain
// them. Items reuse the lesson item schemas; like src/schemas/lesson.ts this file must not import
// ./contracts.ts (a back-import would be circular); schemas/schemas.test.ts keeps it aligned.
import { z } from "zod";
import { choiceItemSchema, tapPitchItemSchema } from "./lesson.ts";

const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const text = (max: number) => z.string().min(1).max(max);

/** The four parts, in the order the learner meets them (D-16). */
export const PART_IDS = [
  "the-game",
  "space-and-phases",
  "watching-and-analysis",
  "scouting-and-data",
] as const;

/** Registry ids that back an item's answer; at least one, none repeated. */
const sources = z
  .array(kebabId)
  .min(1)
  .refine((a) => new Set(a).size === a.length, { message: "items must be unique" });

/** One single-response item: a choice item (3 options in the data, the UI adds "Not sure yet") or a tap-pitch item. */
export const placementItemSchema = z.discriminatedUnion("type", [
  choiceItemSchema.extend({ concept: kebabId, sources }),
  tapPitchItemSchema.extend({ concept: kebabId, sources }),
]);

export const placementPartSchema = z.strictObject({
  id: z.enum(PART_IDS),
  title: text(40),
  items: z.array(placementItemSchema).max(12),
});

/** A PFSA course by name only (D-26), with the later track it leads to where one exists. */
export const pfsaCourseSchema = z.strictObject({
  id: kebabId,
  name: text(80),
  track: kebabId.optional(),
});

export const placementSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    /** `draft` until a separate verifier records the file; the hash of the record ignores this field. */
    status: z.enum(["draft", "shipped"]),
    author: text(120),
    parts: z.array(placementPartSchema).max(8),
    pfsa: z.strictObject({
      source: kebabId,
      courses: z.array(pfsaCourseSchema).min(1).max(12),
    }),
  })
  // Ids are unique across the whole file; JSON Schema cannot say so, the Zod mirror and the validator do.
  .refine(
    (v) => {
      const ids = v.parts.flatMap((p) => p.items.map((i) => i.id));
      return new Set(ids).size === ids.length;
    },
    { message: "item ids must be unique across parts", path: ["parts"] },
  );

export type PlacementItem = z.infer<typeof placementItemSchema>;
export type PlacementPart = z.infer<typeof placementPartSchema>;
export type PfsaCourse = z.infer<typeof pfsaCourseSchema>;
export type Placement = z.infer<typeof placementSchema>;

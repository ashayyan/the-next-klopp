// Glossary contract (LRN-02, D-13): a hand-written Zod 4 mirror of schemas/glossary.schema.json.
// content/glossary.json holds every term a lesson may mark with `<Term id>`. Ids are frozen after
// Phase 6 (additive only). The 30-word limit on a definition, the registry check on `sources` and
// the per-step Term limits are validator rules (scripts/lib/content/rules/glossary.ts), not schema
// rules. Like src/schemas/lesson.ts this file must not import ./contracts.ts (a back-import would
// be circular); the dual-validator test (schemas/schemas.test.ts) keeps it aligned.
import { z } from "zod";
import { dataRef } from "./lesson.ts";

const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const text = (max: number) => z.string().min(1).max(max);

/** A small picture for a term: a legend glyph swatch, or a still of a published scene. */
export const glossaryVisualSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("glyph"), id: kebabId }),
  z.strictObject({ kind: z.literal("scene"), ref: dataRef, t: z.number().min(0).optional() }),
]);

export const glossaryEntrySchema = z.strictObject({
  id: kebabId,
  term: text(40),
  definition: text(400),
  sources: z
    .array(kebabId)
    .min(1)
    .refine((a) => new Set(a).size === a.length, { message: "items must be unique" }),
  concept: kebabId.optional(),
  visual: glossaryVisualSchema.optional(),
  aliases: z.array(text(40)).max(5).optional(),
});

export const glossarySchema = z.strictObject({
  schemaVersion: z.literal(1),
  entries: z
    .array(glossaryEntrySchema)
    .max(500)
    // Whole-item uniqueness is what JSON Schema can say; ids are unique in Zod and in the validator.
    .refine((a) => new Set(a.map((e) => e.id)).size === a.length, {
      message: "entry ids must be unique",
    }),
});

export type GlossaryVisual = z.infer<typeof glossaryVisualSchema>;
export type GlossaryEntry = z.infer<typeof glossaryEntrySchema>;
export type Glossary = z.infer<typeof glossarySchema>;

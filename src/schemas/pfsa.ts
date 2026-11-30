// PFSA course list contract (D-26, docs/decisions/0020): a hand-written Zod 4 mirror of
// schemas/pfsa.schema.json. content/pfsa/pfsa.json holds the course names of the PFSA public course
// page that the once-only PFSA question offers. It is its own content unit, with its own
// verification.json, apart from the placement questions: the page forbids robots, so its record
// needs a person's browser check, and that must not hold the placement items back. Course ids are
// kept in a learner's stored answer, so they are frozen once the file ships. The registry check on
// `source` and the record gate are validator rules (scripts/lib/content/rules/pfsa.ts). Like
// src/schemas/lesson.ts this file must not import ./contracts.ts (a back-import would be circular).
import { z } from "zod";

const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** A PFSA course by name only (D-26), with the later track it leads to where one exists. */
export const pfsaCourseSchema = z.strictObject({
  id: kebabId,
  name: z.string().min(1).max(80),
  track: kebabId.optional(),
});

export const pfsaSchema = z.strictObject({
  schemaVersion: z.literal(1),
  /** `draft` until a separate verifier records the file; the hash of the record ignores this field. */
  status: z.enum(["draft", "shipped"]),
  author: z.string().min(1).max(120),
  /** The registry id of the PFSA public course page. */
  source: kebabId,
  courses: z.array(pfsaCourseSchema).min(1).max(12),
});

export type PfsaCourse = z.infer<typeof pfsaCourseSchema>;
export type Pfsa = z.infer<typeof pfsaSchema>;

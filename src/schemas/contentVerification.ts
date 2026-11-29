// Content-file verification record (D-25, 07-02): a hand-written Zod 4 mirror of
// schemas/content-verification.schema.json. The record sits next to a checked content file
// (content/placement/verification.json, later content/roles/verification.json), written by a
// verifier who is not the file author. It follows the lesson record (src/schemas/lesson.ts
// verificationSchema), with `file` in place of the lesson id and version, and claim ids that are
// item ids, or `<roleId>/<field>/<n>` for role cards (07-06). The rules JSON Schema cannot say
// (verifier differs from author, hash is current, claim set equals the file's, excerpt at most 25
// words, Opus verifier) live in the content validator and in scripts/content/verify-content.ts.
// Like src/schemas/lesson.ts this file must not import ./contracts.ts (circular).
import { z } from "zod";
import { verificationClaimSchema } from "./lesson.ts";

const utcDateTime = z.iso
  .datetime()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?Z$/);
const sha256 = z.string().regex(/^[a-f0-9]{64}$/);

/** The checked content files that carry a record. */
export const CONTENT_VERIFICATION_FILES = [
  "content/placement/placement.json",
  "content/roles/role-cards.json",
] as const;

/** One or more kebab ids joined by `/`: an item id, `pfsa/courses`, or `<roleId>/<field>/<n>`. */
export const contentClaimId = z
  .string()
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/);

export const contentVerificationClaimSchema = verificationClaimSchema
  .omit({ claimId: true, dataRef: true })
  .extend({ claimId: contentClaimId });

export const contentVerificationSchema = z.strictObject({
  file: z.enum(CONTENT_VERIFICATION_FILES),
  contentSha256: sha256,
  author: z.string().min(1).max(120),
  verifier: z.string().min(1).max(120),
  verifierModel: z.string().min(1).max(80),
  verifiedAt: utcDateTime,
  claims: z.array(contentVerificationClaimSchema).max(400),
});

export type ContentVerificationClaim = z.infer<typeof contentVerificationClaimSchema>;
export type ContentVerification = z.infer<typeof contentVerificationSchema>;

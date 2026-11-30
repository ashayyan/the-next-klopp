// Content-file verification record (D-25, 07-02): a hand-written Zod 4 mirror of
// schemas/content-verification.schema.json. The record sits next to a checked content file
// (content/placement/verification.json, content/roles/verification.json, content/pfsa/verification.json,
// per Watch Gym mission content/watch-gym/level-<n>/<id>/verification.json, and per chapter wrap-up
// content/tracks/t01-the-game/verification/<chapterId>.json), written by a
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
  "content/pfsa/pfsa.json",
] as const;

/** A Watch Gym mission file (08-15, D-26): one record per mission, beside it. */
export const MISSION_FILE_PATTERN =
  /^content\/watch-gym\/level-[1-5]\/[a-z0-9]+(?:-[a-z0-9]+)*\/mission\.json$/;

/**
 * A chapter wrap-up (08-19, D-22): one record per chapter, content/tracks/t01-the-game/verification/<chapterId>.json.
 * Its `file` names the chapters file and the chapter, `content/tracks/t01-the-game/chapters.json#<chapterId>`.
 */
export const CHAPTER_FILE_PATTERN =
  /^content\/tracks\/t01-the-game\/chapters\.json#[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** One or more kebab ids joined by `/`: an item id, `pfsa/courses`, or `<roleId>/<field>/<n>`. */
export const contentClaimId = z
  .string()
  .max(200)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/);

/**
 * How the verifier read the source of a claim (07 review follow-up to WR-C-01):
 * - `automated-fetch`: the verifier helper fetched the page (the default; an older record without
 *   `read` means this);
 * - `manual-check`: a person read the page in a browser and the verifier passed `--manual-check`,
 *   the only allowed way for a source whose registry terms say `automated_access: no`;
 * - `not-read`: nobody read it, so the claim needs a manual check. Such a claim has no fetch time,
 *   no passage hash and no excerpt, and its verdict is `unsupported`.
 */
export const CONTENT_READ_MODES = ["automated-fetch", "manual-check", "not-read"] as const;

/** A claim whose source was read, by a fetch or by a person. */
export const contentReadClaimSchema = verificationClaimSchema
  .omit({ claimId: true, dataRef: true })
  .extend({
    claimId: contentClaimId,
    read: z.enum(["automated-fetch", "manual-check"]).optional(),
  });

/** A claim nobody has read yet: recorded honestly, without a made-up fetch time. */
export const contentNotReadClaimSchema = z.strictObject({
  claimId: contentClaimId,
  sourceId: verificationClaimSchema.shape.sourceId,
  url: verificationClaimSchema.shape.url,
  read: z.literal("not-read"),
  verdict: z.literal("unsupported"),
});

export const contentVerificationClaimSchema = z.discriminatedUnion("read", [
  contentReadClaimSchema,
  contentNotReadClaimSchema,
]);

export const contentVerificationSchema = z.strictObject({
  file: z.union([
    z.enum(CONTENT_VERIFICATION_FILES),
    z.string().regex(MISSION_FILE_PATTERN),
    z.string().regex(CHAPTER_FILE_PATTERN),
  ]),
  contentSha256: sha256,
  author: z.string().min(1).max(120),
  verifier: z.string().min(1).max(120),
  verifierModel: z.string().min(1).max(80),
  verifiedAt: utcDateTime,
  claims: z.array(contentVerificationClaimSchema).max(400),
});

export type ContentVerificationClaim = z.infer<typeof contentVerificationClaimSchema>;
export type ContentReadClaim = z.infer<typeof contentReadClaimSchema>;
export type ContentNotReadClaim = z.infer<typeof contentNotReadClaimSchema>;

/** True for a claim nobody has read (`read: "not-read"`). */
export function isNotRead(claim: ContentVerificationClaim): claim is ContentNotReadClaim {
  return claim.read === "not-read";
}
export type ContentVerification = z.infer<typeof contentVerificationSchema>;

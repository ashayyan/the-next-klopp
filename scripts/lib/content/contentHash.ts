// The content hash of a content file's verification record (D-25, 07-02), on the lesson hash
// pattern of ./hash.ts (05-13). One recipe for every checked content file:
//   contentFileSha256 = sha256 hex of
//     the version tag line (HASH_TAG) + the file kind + NUL + canonicalJson(data minus status)
// `status` stays out so a verifier or the author can flip `draft` to `shipped` without staling the
// record (the lesson pattern: the status flip must not stale the record). Any other edit, an item
// answer included, makes the record stale. The recipe is baked into every record: changing it
// stales every record. Erasable TypeScript only.
import { createHash } from "node:crypto";
import { canonicalJson } from "./hash.ts";

/**
 * The checked content files that carry a verification record; 07-06 adds `role-cards`, ADR 0020 `pfsa`,
 * 08-15 `watch-gym` (one record per Watch Gym mission file, content/watch-gym/level-<n>/<id>/).
 */
export type ContentKind = "placement" | "role-cards" | "pfsa" | "watch-gym";

/** The first line of the hashed text; a new recipe gets a new tag. */
const HASH_TAG = "tnk-content-v1";

/** Top-level fields that never enter the hash. */
const UNHASHED = new Set(["status"]);

export function contentFileSha256(kind: ContentKind, data: object): string {
  const kept: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) if (!UNHASHED.has(key)) kept[key] = value;
  return createHash("sha256")
    .update(`${HASH_TAG}\n${kind}\0${canonicalJson(kept)}`, "utf8")
    .digest("hex");
}

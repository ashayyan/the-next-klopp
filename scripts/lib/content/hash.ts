// The lesson content hash of the verification record (QA-01, 05-RESEARCH Pattern 7).
//   contentSha256 = sha256 hex of
//     the version tag line (HASH_TAG) + LF-normalised MDX + "\n\0\n" + canonicalJson(spec minus status, shippedAt)
// `status` and `shippedAt` stay out so flipping shippable to shipped keeps a record valid
// (Pitfall 5); any other edit to the spec or the MDX makes the record stale. The recipe is baked
// into every verification.json: changing it stales every record. Erasable TypeScript only.
import { createHash } from "node:crypto";

/** JSON with keys sorted at every depth and no whitespace; arrays keep their order. */
export function canonicalJson(value: unknown): string {
  return JSON.stringify(sortKeys(value));
}

function sortKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value === null || typeof value !== "object") return value;
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(value).sort()) {
    out[key] = sortKeys((value as Record<string, unknown>)[key]);
  }
  return out;
}

/** The first line of the hashed text; a new recipe gets a new tag. */
const HASH_TAG = "tnk-lesson-v1";

/** Spec fields that never enter the hash. */
const UNHASHED = new Set(["status", "shippedAt"]);

export function contentSha256(spec: object, mdxText: string): string {
  const kept: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(spec)) if (!UNHASHED.has(key)) kept[key] = value;
  const mdx = mdxText.replace(/\r\n/g, "\n");
  return createHash("sha256")
    .update(`${HASH_TAG}\n${mdx}\n\0\n${canonicalJson(kept)}`, "utf8")
    .digest("hex");
}

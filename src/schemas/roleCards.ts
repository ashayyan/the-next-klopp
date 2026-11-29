// Role cards contract (T0-04, D-31..D-33): a hand-written Zod 4 mirror of schemas/role-cards.schema.json.
// content/roles/role-cards.json holds one card for each of the 15 roles in research/roles.json, drawn
// by the Role Map (07-12). A factual line is `{ text, sources, stated }`; a field that no source
// states is `{ notStated: true }` and renders "Not stated in public job ads", never a guess.
// `stated: false` with sources means "typical, varies by club": the source shows the pattern, not this
// exact line (a reporting line is then drawn dashed). Each role has one explicit primary `group`, so a
// role that two group concepts share sits in exactly one column. The registry check on `sources`, the
// role ids, the tier of each role, the target of each reporting line and the word limits are validator
// rules (scripts/lib/content/rules/role-cards.ts), not schema bounds, so the terminal copy can explain
// them. Like src/schemas/lesson.ts this file must not import ./contracts.ts (a back-import would be
// circular); schemas/schemas.test.ts keeps it aligned. Frozen once shipped: additive only.
import { z } from "zod";

const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

const text = (max: number) => z.string().min(1).max(max);

/** The 8 senior roles of brief section 7.1, in brief order. They carry full cards (D-32). */
export const SENIOR_ROLE_IDS = [
  "sporting-director",
  "head-coach",
  "head-of-performance-analysis",
  "head-of-data-science",
  "head-of-recruitment",
  "academy-director",
  "club-ceo",
  "head-of-performance",
] as const;

/** The 7 Track 0 role-group concepts, in Role Map column order (D-31). */
export const ROLE_GROUP_IDS = [
  "club-leadership-roles",
  "coaching-roles",
  "analysis-roles",
  "data-roles",
  "recruitment-roles",
  "academy-roles",
  "performance-roles",
] as const;

/** Registry ids that back a line; at least one, none repeated. */
const sources = z
  .array(kebabId)
  .min(1)
  .refine((a) => new Set(a).size === a.length, { message: "items must be unique" });

/** One factual line with its sources, or the plain statement that no source says. */
export const roleLineSchema = z.union([
  z.strictObject({ text: text(300), sources, stated: z.boolean() }),
  z.strictObject({ notStated: z.literal(true) }),
]);

/** A reporting line: the role it points at (or "board"), drawn solid only when `stated`. */
export const roleReportLineSchema = z.union([
  z.strictObject({ to: kebabId, text: text(300), sources, stated: z.boolean() }),
  z.strictObject({ notStated: z.literal(true) }),
]);

export const roleCardSchema = z.strictObject({
  id: kebabId,
  tier: z.enum(["senior", "supporting"]),
  group: z.enum(ROLE_GROUP_IDS),
  shortTitle: text(26),
  purpose: roleLineSchema,
  reportsTo: roleReportLineSchema,
  responsibilities: z.array(roleLineSchema).min(1).max(5).optional(),
  /** Ids of the cards whose reporting line points at this role; empty reads as not stated. */
  reports: z
    .array(kebabId)
    .max(12)
    .refine((a) => new Set(a).size === a.length, { message: "items must be unique" })
    .optional(),
  decisions: z.array(roleLineSchema).min(1).max(5).optional(),
});

export const roleCardsSchema = z.strictObject({
  schemaVersion: z.literal(1),
  /** `draft` until a separate verifier records the file; the hash of the record ignores this field. */
  status: z.enum(["draft", "shipped"]),
  author: text(120),
  roles: z.array(roleCardSchema).max(20),
});

export type RoleLine = z.infer<typeof roleLineSchema>;
export type RoleReportLine = z.infer<typeof roleReportLineSchema>;
export type RoleCard = z.infer<typeof roleCardSchema>;
export type RoleCards = z.infer<typeof roleCardsSchema>;

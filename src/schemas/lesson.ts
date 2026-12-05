// Content contracts of Phase 5: hand-written Zod 4 mirrors of schemas/lesson.schema.json (lesson
// spec v1, CONT-01), schemas/verification.schema.json (QA-01) and schemas/whats-new.schema.json
// (PLAT-02). JSON Schema is the language-neutral source of truth; schemas/schemas.test.ts
// proves both validators reach the same verdict on every fixture. Frozen: additive changes only.
//
// Cross-document and authoring rules (MDX step parity, stage order, duration 5-12, ids that exist,
// prerequisite cycles, citations, interaction props per registry id) live in the content
// validator (scripts/lib/content/), not here. ADR 0011.
import { z } from "zod";

// kebabId and isoDate mirror schemas/common.schema.json $defs. They are re-declared here, not
// imported from ./contracts.ts, because contracts.ts imports this module (a back-import would be a
// circular ESM import). The dual-validator harness keeps them aligned.
const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const isoDate = z.iso.date();

// JSON Schema maxLength counts code points and Zod counts UTF-16 units; they differ only for
// characters outside the Basic Multilingual Plane, which lesson copy does not use.
const text = (max: number) => z.string().min(1).max(max);

/** Mirrors `uniqueItems: true`. */
function unique<T extends z.ZodType>(item: T) {
  return z.array(item).refine((a) => new Set(a).size === a.length, {
    message: "items must be unique",
  });
}

/** The Lesson Loop, exact and ordered (PROJECT.md, 05-CONTEXT). */
export const LESSON_STAGES = [
  "hook",
  "see",
  "touch",
  "predict",
  "reveal",
  "do",
  "lock-in",
  "connect",
] as const;

/** The seven lesson templates of DESIGN.md section 6. */
export const LESSON_TEMPLATES = [
  "concept",
  "simulation",
  "data-lab",
  "case-study",
  "regulation",
  "review",
  "capstone",
] as const;

export const LESSON_STATUSES = ["draft", "review", "shippable", "shipped"] as const;

export type LessonStage = (typeof LESSON_STAGES)[number];
export type LessonTemplate = (typeof LESSON_TEMPLATES)[number];
export type LessonStatus = (typeof LESSON_STATUSES)[number];

/** `<dataset>/<version>/<file>`, version pinned as `v<N>-<hash>` (e.g. `wyscout/v1-809b8aff1fda/x.json`). */
export const dataRef = z.string().regex(/^[a-z0-9-]+\/v\d+-[a-z0-9]+\/[A-Za-z0-9._-]+$/);

const idList = unique(kebabId);
const dataRefList = unique(dataRef);

export const lessonStepSchema = z.strictObject({
  id: kebabId,
  stage: z.enum(LESSON_STAGES),
  /** The MDX `<Step>` anchor; defaults to `id` when absent. */
  screen: kebabId.optional(),
  /** Registry id plus props; props are checked per id by the interaction registry (05-11). */
  interaction: z
    .strictObject({
      id: kebabId,
      props: z.record(z.string(), z.unknown()),
    })
    .optional(),
  dataRefs: dataRefList,
});

/** Pitch geometry in canonical metres: x along the 105 m length, y across the 68 m width. */
const pitchX = z.number().min(0).max(105);
const pitchY = z.number().min(0).max(68);
const pitchPoint = z.tuple([pitchX, pitchY]);
const polygon = z.array(pitchPoint).min(3).max(12);
/** Attack direction of the team a pitch question names; absent means "plus-x". */
const attackDirection = z.enum(["plus-x", "minus-x"]);
const toleranceMetres = z.number().min(1).max(20);

/**
 * One phase of a moving scene, anchored on a scene event (ADR 0012 rule 3). `fromEvent` must rise
 * from one phase to the next; JSON Schema cannot say so, the content validator checks it.
 */
export const scenePhaseSchema = z.strictObject({
  fromEvent: z.number().int().min(0),
  name: text(30),
  nickname: text(20),
  text: text(300),
});
export const scenePhases = z.array(scenePhaseSchema).min(1).max(8);

/** Skill tags (D-41): kebab ids, at most 10, feeding the per-skill progress view. */
const skillIds = unique(kebabId).max(10);

export const choiceItemSchema = z.strictObject({
  id: kebabId,
  type: z.literal("choice"),
  question: text(200),
  options: z
    .array(z.strictObject({ id: kebabId, label: text(120) }))
    .min(2)
    .max(4),
  answer: kebabId,
  explanation: text(400),
  skills: skillIds.optional(),
  /**
   * Additive (D-13): `false` keeps the item in the lesson only. Answering it writes an attempt and
   * never creates a review card, so app-meta lessons (the app tour) add nothing to the reviews.
   */
  review: z.boolean().optional(),
});

/** tap-pitch (D-19): the answer is a spot with a tolerance, or a zone, in canonical metres. */
export const tapPitchItemSchema = z.strictObject({
  id: kebabId,
  type: z.literal("tap-pitch"),
  question: text(200),
  attack: attackDirection.optional(),
  answer: z.discriminatedUnion("kind", [
    z.strictObject({
      kind: z.literal("point"),
      x: pitchX,
      y: pitchY,
      tolerance: toleranceMetres.optional(),
    }),
    z.strictObject({ kind: z.literal("zone"), polygon }),
  ]),
  zones: z
    .array(z.strictObject({ id: kebabId, label: text(40), polygon }))
    .min(2)
    .max(6)
    .optional(),
  scene: dataRef.optional(),
  atEvent: z.number().int().min(0).optional(),
  phases: scenePhases.optional(),
  explanation: text(400),
  skills: skillIds.optional(),
});

/**
 * arrange-shape (D-19): drag 3 to 11 players onto target spots. `targets` matches `players` in
 * length and `shapeLines` names existing player ids; JSON Schema cannot say so, the validator does.
 */
export const arrangeShapeItemSchema = z.strictObject({
  id: kebabId,
  type: z.literal("arrange-shape"),
  question: text(200),
  attack: attackDirection.optional(),
  players: z
    .array(
      z.strictObject({
        id: kebabId,
        label: text(20),
        x: pitchX,
        y: pitchY,
        zone: kebabId.optional(),
      }),
    )
    .min(3)
    .max(11),
  targets: z
    .array(z.strictObject({ x: pitchX, y: pitchY }))
    .min(3)
    .max(11),
  zones: z
    .array(z.strictObject({ id: kebabId, label: text(40), polygon }))
    .min(2)
    .max(11)
    .optional(),
  tolerance: toleranceMetres.optional(),
  shapeLines: z
    .array(z.tuple([kebabId, kebabId]))
    .max(30)
    .optional(),
  scene: dataRef.optional(),
  atEvent: z.number().int().min(0).optional(),
  phases: scenePhases.optional(),
  explanation: text(400),
  skills: skillIds.optional(),
});

export const quizItemSchema = z.discriminatedUnion("type", [
  choiceItemSchema,
  tapPitchItemSchema,
  arrangeShapeItemSchema,
]);

export const lessonSchema = z.strictObject({
  id: kebabId,
  version: z.number().int().min(1),
  title: text(40),
  track: z.string().regex(/^t\d{2}-[a-z0-9-]+$/),
  chapter: z.string().regex(/^part-[a-g]$/),
  concepts: unique(kebabId).refine((a) => a.length >= 1, { message: "at least one concept" }),
  prerequisites: idList,
  durationMin: z.number().int().min(1).max(60),
  effort: z.enum(["low", "normal"]),
  status: z.enum(LESSON_STATUSES),
  author: text(120),
  roles: idList,
  competencies: idList,
  template: z.enum(LESSON_TEMPLATES),
  steps: z.array(lessonStepSchema).min(1).max(40),
  quiz: z.array(quizItemSchema).max(20),
  sources: idList,
  dataRefs: dataRefList,
  shippedAt: isoDate.optional(),
  /** The golden lesson (07 D-06): the layers spec walks it and the fixtures build keeps it as a draft. */
  reference: z.boolean().optional(),
});

export type LessonStep = z.infer<typeof lessonStepSchema>;
export type QuizItem = z.infer<typeof quizItemSchema>;
export type ChoiceItem = z.infer<typeof choiceItemSchema>;
export type TapPitchItem = z.infer<typeof tapPitchItemSchema>;
export type ArrangeShapeItem = z.infer<typeof arrangeShapeItemSchema>;
export type ScenePhase = z.infer<typeof scenePhaseSchema>;
export type LessonSpec = z.infer<typeof lessonSchema>;

// Shared helpers for the verification record, mirroring schemas/common.schema.json $defs.
const utcDateTime = z.iso
  .datetime()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d:[0-5]\d(\.\d+)?Z$/);
const sha256 = z.string().regex(/^[a-f0-9]{64}$/);

export const VERIFICATION_VERDICTS = ["supported", "unsupported", "contested"] as const;

/**
 * One verified claim. `claimId` is `<stepId>/<component>-<n>`, counted per step in document order,
 * with `.side-<n>` for each `<Contested>` side (05-RESEARCH Pattern 7). `url` is http(s) or a
 * root-relative `/data/` path for a data-bound stat. The 25-word excerpt limit is the validator's.
 */
export const verificationClaimSchema = z.strictObject({
  claimId: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z]+-\d+(?:\.side-\d+)?$/),
  sourceId: kebabId,
  dataRef: dataRef.optional(),
  url: z.string().regex(/^(?:https?:\/\/[^\s/$.?#][^\s]*|\/data\/[A-Za-z0-9._/-]+)$/),
  fetchedAt: utcDateTime,
  excerptSha256: sha256,
  excerpt: text(300),
  excerptId: kebabId.optional(),
  verdict: z.enum(VERIFICATION_VERDICTS),
});

/**
 * A claim a person read in a browser (ADR 0017, 08.1-02): the source's terms forbid automated
 * access, so the verifier passed --manual-check. A claim without `read` is an automated fetch.
 */
export const verificationReadClaimSchema = verificationClaimSchema.extend({
  read: z.enum(["automated-fetch", "manual-check"]).optional(),
});

/**
 * A claim nobody has read yet, recorded honestly: no fetch time, passage hash or excerpt, and the
 * verdict `unsupported`, so the shippable gate keeps the lesson from shipping until a person checks it.
 */
export const verificationNotReadClaimSchema = z.strictObject({
  claimId: verificationClaimSchema.shape.claimId,
  sourceId: verificationClaimSchema.shape.sourceId,
  dataRef: verificationClaimSchema.shape.dataRef,
  url: verificationClaimSchema.shape.url,
  read: z.literal("not-read"),
  verdict: z.literal("unsupported"),
});

export const verificationRecordClaimSchema = z.discriminatedUnion("read", [
  verificationReadClaimSchema,
  verificationNotReadClaimSchema,
]);

/** verification.json next to a lesson (QA-01). Semantic checks are the validator's (05-13). */
export const verificationSchema = z.strictObject({
  lessonId: kebabId,
  lessonVersion: z.number().int().min(1),
  contentSha256: sha256,
  author: text(120),
  verifier: text(120),
  verifierModel: text(80),
  verifiedAt: utcDateTime,
  claims: z.array(verificationRecordClaimSchema).max(200),
});

/** A claim whose source was read (by a fetch or by a person): the shape every excerpt check needs. */
export type VerificationClaim = z.infer<typeof verificationReadClaimSchema>;
export type VerificationNotReadClaim = z.infer<typeof verificationNotReadClaimSchema>;
/** One claim of a lesson's verification.json: read, or not read yet. */
export type VerificationRecordClaim = z.infer<typeof verificationRecordClaimSchema>;

/** True for a claim nobody has read (`read: "not-read"`). */
export function isLessonClaimNotRead(
  claim: VerificationRecordClaim,
): claim is VerificationNotReadClaim {
  return claim.read === "not-read";
}
export type VerificationRecord = z.infer<typeof verificationSchema>;

/** What kind of build change a What's new entry announces (FEED-01). */
export const whatsNewKinds = ["chapter", "atom", "platform", "fix"] as const;

/**
 * An internal path only (FEED-01, threat T-14-01): starts with one `/`, no scheme, no `//`, no
 * backslash, no whitespace or control character, no `..` segment. That the path is one of the app's
 * routes is checked by the content validator, which can read the route table.
 */
export const internalHref = z
  .string()
  .min(1)
  .max(120)
  .regex(/^\/(?!\/)[A-Za-z0-9\-._~/?=&#]*$/, "an internal path starting with one /")
  .refine((value) => !value.split(/[?#]/)[0]?.split("/").includes(".."), "no .. segment");

/**
 * content/whats-new.json (PLAT-02), newest entry first. FEED-01 adds four optional fields: the
 * roadmap `phase` the entry belongs to, the `atom` id it ships (or null), its `kind` and a deep
 * `href` into the app. Old entries without them stay valid.
 */
export const whatsNewEntrySchema = z.strictObject({
  date: isoDate,
  title: text(60),
  summary: text(200),
  lessonIds: unique(kebabId),
  phase: z
    .string()
    .regex(/^\d{1,3}(\.\d{1,2})?$/, "a roadmap phase number")
    .optional(),
  atom: z
    .string()
    .regex(/^T\d{2}\.\d{1,2}\.\d{1,2}$/, "an atom id such as T01.2.1")
    .nullable()
    .optional(),
  kind: z.enum(whatsNewKinds).optional(),
  href: internalHref.optional(),
});

export const whatsNewSchema = z.strictObject({
  schemaVersion: z.literal(1),
  entries: z.array(whatsNewEntrySchema).max(500),
});

export type WhatsNewEntry = z.infer<typeof whatsNewEntrySchema>;
export type WhatsNew = z.infer<typeof whatsNewSchema>;

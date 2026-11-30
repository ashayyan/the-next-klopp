// Track chapters (D-01, D-02, ADR 0022): a hand-written Zod 4 mirror of schemas/chapters.schema.json.
// content/tracks/<track>/chapters.json groups a track's lessons into short study chapters. A
// "chapter" here is a study group of lessons; the lesson spec field `chapter` keeps its meaning of
// the brief Part (ADR 0011) and is untouched. Chapter ids are kebab and frozen once shipped. Cross-
// document rules (every listed lesson exists and is in this track, coverage of the track's concepts,
// the end block complete, a chapter id never equal to a lesson id) are validator rules, not schema
// bounds, so the terminal copy can explain them. Like src/schemas/lesson.ts this file must not
// import ./contracts.ts (circular); schemas/schemas.test.ts keeps it aligned with the JSON Schema.
import { z } from "zod";

const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = (max: number) => z.string().min(1).max(max);

/** Mirrors `uniqueItems: true` on an id array. */
function unique<T extends z.ZodType>(item: T) {
  return z.array(item).refine((a) => new Set(a).size === a.length, {
    message: "items must be unique",
  });
}

/** The chapter wrap-up (D-21, D-22): one mission, one two-sentence task, one scout question. */
export const chapterEndSchema = z.strictObject({
  /** The Watch Gym mission of the wrap-up; not frozen (D-29). The validator checks it exists. */
  missionId: kebabId,
  task: z.strictObject({ prompt: text(200) }),
  scout: z.strictObject({
    prompt: text(240),
    /** Two or three points the learner can compare their answer with; each is a claim with sources. */
    modelAnswer: z
      .array(z.strictObject({ text: text(200), sources: unique(kebabId).min(1) }))
      .min(2)
      .max(3),
  }),
});

export const chapterSchema = z.strictObject({
  id: kebabId,
  /** At most 32 characters, so the title and its badge wrap without overflow at 320 px. */
  title: text(32),
  /** The concepts of research/concept-map.json this chapter teaches. */
  concepts: unique(kebabId).min(1),
  /** The lesson ids of the chapter in study order. A lesson is listed here once it exists. */
  lessons: unique(kebabId).min(1),
  /** Who wrote the wrap-up; a verifier is never the author (08-19, ADR 0017). Needed once the wrap-up has an end block. */
  author: text(120).optional(),
  end: chapterEndSchema.optional(),
});

export const chaptersSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    track: z.literal("t01-the-game"),
    /** How many chapters the track will have; the file lists only the chapters whose lessons exist. */
    chapterCount: z.number().int().min(1).max(12),
    chapters: z.array(chapterSchema).min(1).max(12),
  })
  // Chapter ids are unique, and a lesson sits in one chapter only; JSON Schema cannot say either for
  // a property of an object, the Zod mirror does.
  .refine(
    (v) => {
      const ids = v.chapters.map((c) => c.id);
      return new Set(ids).size === ids.length;
    },
    { message: "chapter ids must be unique", path: ["chapters"] },
  )
  .refine(
    (v) => {
      const lessons = v.chapters.flatMap((c) => c.lessons);
      return new Set(lessons).size === lessons.length;
    },
    { message: "a lesson belongs to one chapter only", path: ["chapters"] },
  );

export type ChapterEnd = z.infer<typeof chapterEndSchema>;
export type Chapter = z.infer<typeof chapterSchema>;
export type Chapters = z.infer<typeof chaptersSchema>;

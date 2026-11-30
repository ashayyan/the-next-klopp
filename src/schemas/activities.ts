// Track 0 activities (T0-01, D-36): a hand-written Zod 4 mirror of schemas/activities.schema.json.
// content/tracks/t00-start-here/activities.json lists the three parts of Start Here that are pages,
// not lessons (placement, goals, Role Map), so the Track 0 page can list them with the lessons in
// curriculum order. An activity never gates, unlocks or counts toward a track badge. The `route` is
// a closed enum (threat T-07-37): a link is built only from one of these three paths. That each
// concept id exists in research/concept-map.json is a validator rule (scripts/lib/content/rules/
// activities.ts), not a schema bound, so the terminal copy can explain it. Like
// src/schemas/lesson.ts this file must not import ./contracts.ts (circular);
// schemas/schemas.test.ts keeps it aligned with the JSON Schema.
import { z } from "zod";

const kebabId = z
  .string()
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);

/** The three pages an activity may open. */
export const ACTIVITY_ROUTES = ["/start/placement", "/goals", "/roles"] as const;

export const activitySchema = z.strictObject({
  id: kebabId,
  title: z.string().min(1).max(40),
  route: z.enum(ACTIVITY_ROUTES),
  /** The concept the activity belongs to; its place in the concept map sets its place in the list. */
  concept: kebabId,
  /** Minutes the whole activity takes, when worth saying. */
  durationMin: z.number().int().min(1).max(60).optional(),
});

export const activitiesSchema = z
  .strictObject({
    schemaVersion: z.literal(1),
    activities: z.array(activitySchema).max(12),
  })
  // Ids are unique; JSON Schema cannot say so for a property of an object, the Zod mirror does.
  .refine(
    (v) => {
      const ids = v.activities.map((a) => a.id);
      return new Set(ids).size === ids.length;
    },
    { message: "activity ids must be unique", path: ["activities"] },
  );

export type Activity = z.infer<typeof activitySchema>;
export type Activities = z.infer<typeof activitiesSchema>;

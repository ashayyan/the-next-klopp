// Which status badge a lesson carries (05-UI-SPEC "Dev status badge"). The three status labels are
// dev-server only: the table sits behind `import.meta.env.DEV`, so the production build drops the
// words (the bundle gate looks for them). "Test fixture" is not a dev label: a fixture lesson is
// marked in every build that contains it (the fixtures build and `VITE_INCLUDE_FIXTURES=1`).
import type { LessonStatus } from "../../schemas/lesson.ts";

const DEV_STATUS_LABELS = import.meta.env.DEV
  ? ({ draft: "Draft", review: "In review", shippable: "Ready to ship" } as const)
  : null;

export type DevBadge =
  | NonNullable<typeof DEV_STATUS_LABELS>[keyof NonNullable<typeof DEV_STATUS_LABELS>]
  | "Test fixture";

export function devBadgeFor(
  status: LessonStatus,
  opts: { dev: boolean; fixture: boolean },
): DevBadge | null {
  if (opts.fixture) return "Test fixture";
  if (!opts.dev || DEV_STATUS_LABELS === null) return null;
  return status === "shipped" ? null : DEV_STATUS_LABELS[status];
}

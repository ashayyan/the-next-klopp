// What's new (PLAT-02, 05-CONTEXT "What's new source?"): a shipped lesson is always announced, so
// a `shipped` lesson that no content/whats-new.json entry lists fails, and an entry that lists an
// id which is not a lesson fails too. The feed-wide check runs once, with the first lesson of the
// run, so a bad id is reported a single time. Messages follow the 05-13 plan copy.
// Erasable TypeScript only.
import { lineIn } from "./ids.ts";
import type { Issue, LessonInput, RuleContext, RuleEntry } from "./index.ts";

function whatsNew(lesson: LessonInput, ctx: RuleContext): Issue[] {
  const issues: Issue[] = [];
  const feed = ctx.whatsNew;
  const entries = feed?.data?.entries ?? [];
  const spec = lesson.spec;

  if (spec?.status === "shipped" && !entries.some((e) => e.lessonIds.includes(spec.id))) {
    issues.push({
      file: lesson.specPath,
      line: lineIn(lesson.specText, "status"),
      ruleId: "whats-new",
      message: `Lesson “${spec.id}” is shipped but no entry in content/whats-new.json lists it. Add an entry with its date, then validate again.`,
    });
  }

  if (feed === null || lesson !== ctx.lessons[0]) return issues;
  if (feed.data === null) {
    issues.push({
      file: feed.file,
      line: 1,
      ruleId: "whats-new",
      message:
        "content/whats-new.json breaks the What’s new schema (schemas/whats-new.schema.json). Fix it, then validate again.",
    });
    return issues;
  }
  const lessonIds = new Set(ctx.lessons.map((l) => l.spec?.id).filter((id) => id !== undefined));
  const reported = new Set<string>();
  for (const entry of feed.data.entries) {
    for (const id of entry.lessonIds) {
      if (lessonIds.has(id) || reported.has(id)) continue;
      reported.add(id);
      issues.push({
        file: feed.file,
        line: lineIn(feed.text, id),
        ruleId: "whats-new",
        message: `content/whats-new.json lists “${id}”, which is not a lesson. Fix the id.`,
      });
    }
  }
  return issues;
}

export const whatsNewRules: readonly RuleEntry[] = [{ id: "whats-new", run: whatsNew }];

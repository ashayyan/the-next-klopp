// What's new (PLAT-02, 05-CONTEXT "What's new source?"): a shipped lesson is always announced, so
// a `shipped` lesson that no content/whats-new.json entry lists fails, and an entry that lists an
// id which is not a shipped study lesson (unknown, a draft, a fixture) fails too. The feed-wide
// check runs once per validation (`runOnce`), also in a tree with no lessons (IN-04), so a bad id is
// reported a single time. Messages follow the 05-13 plan copy.
// Erasable TypeScript only.
import { hrefIsRoute } from "../../feed.ts";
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

  return issues;
}

/** The feed itself: schema, and every listed id a shipped study lesson. Runs once per validation. */
function whatsNewFeed(ctx: RuleContext): Issue[] {
  const issues: Issue[] = [];
  const feed = ctx.whatsNew;
  if (feed === null) return issues;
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
  // The build feed fields (FEED-01): a deep link is one of the study routes, an atom id is on the roadmap.
  const refs = ctx.feedRefs;
  if (refs) {
    const atoms = new Set(refs.atomIds);
    for (const entry of feed.data.entries) {
      if (entry.href !== undefined && !hrefIsRoute(entry.href, refs.routes))
        issues.push({
          file: feed.file,
          line: lineIn(feed.text, entry.href),
          ruleId: "whats-new",
          message: `content/whats-new.json entry “${entry.title}” links to “${entry.href}”, which is not a route of the app. Use an internal path such as /tracks or /learn/<lesson-id>.`,
        });
      if (typeof entry.atom === "string" && !atoms.has(entry.atom))
        issues.push({
          file: feed.file,
          line: lineIn(feed.text, entry.atom),
          ruleId: "whats-new",
          message: `content/whats-new.json entry “${entry.title}” names atom “${entry.atom}”, which is not in docs/coverage/atoms.json. Fix the id.`,
        });
    }
  }
  const byId = new Map<string, LessonInput>();
  for (const l of ctx.lessons) if (l.spec && !byId.has(l.spec.id)) byId.set(l.spec.id, l);
  const reported = new Set<string>();
  for (const entry of feed.data.entries) {
    for (const id of entry.lessonIds) {
      if (reported.has(id)) continue;
      const listed = byId.get(id);
      // Only a shipped study lesson may be announced: an entry for a draft or a fixture would ship
      // its title and summary in the study build for content that is not there (WR-09).
      const message =
        listed === undefined
          ? `content/whats-new.json lists “${id}”, which is not a lesson. Fix the id.`
          : listed.spec?.status !== "shipped"
            ? `content/whats-new.json lists “${id}”, which is ${listed.spec?.status ?? "not valid"}, not shipped. Add the entry when the lesson ships.`
            : listed.fixture
              ? `content/whats-new.json lists “${id}”, which is a fixture lesson. Announce study lessons only.`
              : null;
      if (message === null) continue;
      reported.add(id);
      issues.push({ file: feed.file, line: lineIn(feed.text, id), ruleId: "whats-new", message });
    }
  }
  return issues;
}

export const whatsNewRules: readonly RuleEntry[] = [
  { id: "whats-new", run: whatsNew, runOnce: whatsNewFeed },
];

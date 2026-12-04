// Stable preview (FEED-03, Phase 14 CONTEXT D-04): `npm run preview:push` force-pushes the current HEAD
// to the long-lived `preview` branch, so Vercel keeps rebuilding one fixed branch alias:
//   https://the-next-klopp-git-preview-ashayyans-projects.vercel.app
// The alias sits behind the same Vercel Authentication as every other deployment. This script makes no
// share link and uses no bypass token.
//   npm run preview:push [-- --dry-run]
// Refuses (exit 1) when HEAD is detached, is main or master, or the working tree is dirty, and when
// `npm run coverage:check` fails. --dry-run does the same checks and prints the push without making it.
// git and npm are spawned with argument arrays, never a shell string. Erasable TypeScript only.

import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const USAGE = "usage: npm run preview:push [-- --dry-run]";
const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const PREVIEW_BRANCH = "preview";
export const PREVIEW_URL = "https://the-next-klopp-git-preview-ashayyans-projects.vercel.app";
export const PROTECTED: ReadonlySet<string> = new Set(["main", "master"]);

/** Why a push must not happen, or null when it may. `branch` is empty for a detached HEAD. */
export function refusal(branch: string, status: string): string | null {
  if (branch === "" || branch === "HEAD") return "HEAD is detached. Check out a branch first.";
  if (PROTECTED.has(branch))
    return `HEAD is on ${branch}. Merged work is served by production; push a work branch to the preview.`;
  if (status.trim() !== "")
    return "the working tree has uncommitted or untracked files. Commit or remove them first.";
  return null;
}

/** Refuse when `git status` itself failed: an empty output would otherwise read as a clean tree. */
export function preflight(branch: string, status: { code: number; out: string }): string | null {
  if (status.code !== 0)
    return `git status failed (exit ${status.code}), so the tree cannot be shown clean. Fix the repository first.`;
  return refusal(branch, status.out);
}

/** The one git push this script may run: HEAD to refs/heads/preview on origin. */
export function pushArgs(): string[] {
  return ["push", "--force", "origin", `HEAD:refs/heads/${PREVIEW_BRANCH}`];
}

function run(command: string, args: string[], inherit = false): { code: number; out: string } {
  const result = spawnSync(command, args, {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: inherit ? "inherit" : ["ignore", "pipe", "pipe"],
  });
  return { code: result.status ?? 1, out: (result.stdout ?? "").toString() };
}

function main(argv: string[]): number {
  const dry = argv.includes("--dry-run");
  if (argv.some((a) => a !== "--dry-run")) {
    console.error(USAGE);
    return 2;
  }
  const branch = run("git", ["symbolic-ref", "--quiet", "--short", "HEAD"]).out.trim();
  const why = preflight(branch, run("git", ["status", "--porcelain"]));
  if (why !== null) {
    console.error(`preview:push refused: ${why}`);
    return 1;
  }
  // npm sets npm_execpath to its own script, so no `.cmd` shim and no shell is needed (Windows too).
  const npm = process.env.npm_execpath;
  if (!npm) {
    console.error("preview:push refused: run it as `npm run preview:push` so the gate runs first.");
    return 1;
  }
  if (run(process.execPath, [npm, "run", "coverage:check"], true).code !== 0) {
    console.error("preview:push refused: npm run coverage:check failed.");
    return 1;
  }
  const push = pushArgs();
  if (dry) {
    console.log(`preview:push (dry run): would run git ${push.join(" ")} from ${branch}`);
    return 0;
  }
  if (run("git", push, true).code !== 0) {
    console.error("preview:push: git push failed.");
    return 1;
  }
  console.log(`preview:push: ${branch} is now the preview. Vercel builds it at ${PREVIEW_URL}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  process.exit(main(process.argv.slice(2)));

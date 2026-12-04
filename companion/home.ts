// The companion data folder (ADR 0030, CONTEXT D-04): `%USERPROFILE%\.klopp-companion` or BUDDY_HOME.
// First run creates it, writes the pairing token (32 random bytes, base64url) and a .gitignore that
// keeps the token out of the folder's own history, and runs `git init` when git is on PATH. The
// folder is never inside the app repo and is never pushed. Later phases add SOUL.md, USER.md,
// MEMORY.md, journal/ and skills/ here.
// A BUDDY_HOME inside the app repo or inside any other git working tree is refused before anything
// is written (WR-07): the token would sit in that tree's working copy, and `git init` would nest a
// repository in it.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

/** 32 bytes as base64url without padding: always 43 characters. */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
export const TOKEN_FILE = "token";
/**
 * What the folder's own .gitignore must name: the pairing token, the lesson index files and the
 * downloaded voice files (ADR 0033: weights never enter any history).
 */
const IGNORED = ["token", "*.sqlite", "voices/"];

export type GitState = "initialised" | "present" | "unavailable" | "failed";

export interface CompanionHome {
  dir: string;
  token: string;
  /** True when this run wrote a new token (first run, or the old file was unreadable). */
  created: boolean;
  git: GitState;
}

/** A data folder Libero refuses to use; the message is safe to print. */
export class HomeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "HomeError";
  }
}

export function newToken(): string {
  return randomBytes(32).toString("base64url");
}

function readToken(file: string): string | null {
  try {
    const text = readFileSync(file, "utf8").trim();
    return TOKEN_PATTERN.test(text) ? text : null;
  } catch {
    return null;
  }
}

/** True when `child` is `parent` or lies inside it (case-insensitive on Windows). */
function within(child: string, parent: string): boolean {
  const rel = relative(resolve(parent), resolve(child));
  return rel === "" || (!rel.startsWith("..") && !/^[a-zA-Z]:/.test(rel));
}

/** The nearest folder of `dir` that exists (the folder itself, or an ancestor). */
function nearestExisting(dir: string): string {
  let current = resolve(dir);
  while (!existsSync(current)) {
    const up = dirname(current);
    if (up === current) break;
    current = up;
  }
  return current;
}

/** `dir` with its existing part resolved to the real long path (8.3 names and links undone). */
function canonical(dir: string): string {
  const target = resolve(dir);
  const base = nearestExisting(target);
  try {
    return join(realpathSync.native(base), relative(base, target));
  } catch {
    return target;
  }
}

/**
 * Why `dir` cannot be the data folder, or null when it can: inside the app repo, or inside a git
 * working tree that is not the folder's own repository.
 */
export function unsafeHome(
  dir: string,
  options: { appRoot?: string; gitBinary?: string } = {},
): string | null {
  const target = canonical(dir);
  if (options.appRoot && within(target, canonical(options.appRoot))) {
    return `${target} is inside the app repo; set BUDDY_HOME to a folder outside it`;
  }
  const probe = spawnSync(
    options.gitBinary ?? "git",
    ["-C", nearestExisting(target), "rev-parse", "--show-toplevel"],
    { encoding: "utf8", windowsHide: true },
  );
  if (probe.error || probe.status !== 0) return null;
  const top = probe.stdout.trim();
  if (top === "") return null;
  const tree = canonical(top);
  // The folder's own repository (created by an earlier run) is fine.
  if (relative(tree, target) === "") return null;
  if (within(target, tree)) {
    return `${target} is inside the git working tree ${tree}; set BUDDY_HOME to a folder outside it`;
  }
  return null;
}

/** `git init` the folder when git runs and the folder is not a repository yet. Never throws. */
export function initGit(dir: string, gitBinary = "git"): GitState {
  if (existsSync(join(dir, ".git"))) return "present";
  const probe = spawnSync(gitBinary, ["--version"], { stdio: "ignore", windowsHide: true });
  if (probe.error || probe.status !== 0) return "unavailable";
  // `-C` instead of a working directory: git is never looked up inside the data folder (IN-02).
  const init = spawnSync(gitBinary, ["-C", dir, "init", "-q"], {
    stdio: "ignore",
    windowsHide: true,
  });
  return init.error || init.status !== 0 ? "failed" : "initialised";
}

/** Write the folder's .gitignore, or add the missing entries to one that already exists. */
function ensureIgnore(dir: string): void {
  const ignore = join(dir, ".gitignore");
  if (!existsSync(ignore)) {
    writeFileSync(
      ignore,
      `# The pairing token and the lesson index never enter this folder's history.\n${IGNORED.join("\n")}\n`,
      "utf8",
    );
    return;
  }
  const text = readFileSync(ignore, "utf8");
  const lines = new Set(text.split(/\r?\n/).map((l) => l.trim()));
  const missing = IGNORED.filter((entry) => !lines.has(entry));
  if (missing.length === 0) return;
  appendFileSync(
    ignore,
    `${text.endsWith("\n") || text === "" ? "" : "\n"}${missing.join("\n")}\n`,
  );
}

/**
 * Create or open the data folder and its token. Throws HomeError, before writing anything, for a
 * folder inside the app repo (`appRoot`) or another git working tree. `gitBinary` is for tests.
 */
export function initHome(
  dir: string,
  options: { gitBinary?: string; appRoot?: string } = {},
): CompanionHome {
  const unsafe = unsafeHome(dir, options);
  if (unsafe !== null) throw new HomeError(unsafe);
  mkdirSync(dir, { recursive: true });
  ensureIgnore(dir);
  const file = join(dir, TOKEN_FILE);
  let token = readToken(file);
  let created = false;
  if (token === null) {
    token = newToken();
    // Owner-only where the file system supports modes (POSIX); on Windows the profile folder is
    // already private to the account.
    writeFileSync(file, `${token}\n`, { encoding: "utf8", mode: 0o600 });
    created = true;
  }
  const git = initGit(dir, options.gitBinary);
  return { dir, token, created, git };
}

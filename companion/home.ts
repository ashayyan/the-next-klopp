// The companion data folder (ADR 0030, CONTEXT D-04): `%USERPROFILE%\.klopp-companion` or BUDDY_HOME.
// First run creates it, writes the pairing token (32 random bytes, base64url) and a .gitignore that
// keeps the token out of the folder's own history, and runs `git init` when git is on PATH. The
// folder is never inside the app repo and is never pushed. Later phases add SOUL.md, USER.md,
// MEMORY.md, journal/ and skills/ here.
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/** 32 bytes as base64url without padding: always 43 characters. */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
export const TOKEN_FILE = "token";

export type GitState = "initialised" | "present" | "unavailable" | "failed";

export interface CompanionHome {
  dir: string;
  token: string;
  /** True when this run wrote a new token (first run, or the old file was unreadable). */
  created: boolean;
  git: GitState;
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

/** `git init` the folder when git runs and the folder is not a repository yet. Never throws. */
export function initGit(dir: string, gitBinary = "git"): GitState {
  if (existsSync(join(dir, ".git"))) return "present";
  const probe = spawnSync(gitBinary, ["--version"], { stdio: "ignore", windowsHide: true });
  if (probe.error || probe.status !== 0) return "unavailable";
  const init = spawnSync(gitBinary, ["init", "-q"], {
    cwd: dir,
    stdio: "ignore",
    windowsHide: true,
  });
  return init.error || init.status !== 0 ? "failed" : "initialised";
}

/** Create or open the data folder and its token. `gitBinary` is for tests. */
export function initHome(dir: string, options: { gitBinary?: string } = {}): CompanionHome {
  mkdirSync(dir, { recursive: true });
  const ignore = join(dir, ".gitignore");
  if (!existsSync(ignore)) {
    writeFileSync(
      ignore,
      "# The pairing token never enters this folder's history.\ntoken\n",
      "utf8",
    );
  }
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

// Git for the memory folder (ADR 0034, T-40-06). Every call is `git -C <home> …` with an argument
// array and no shell, so a note, a commit message or a commit id can never become a command or a
// flag of another command. Git is never started with its working directory inside the data folder
// (on Windows a program can be found in the working directory first). Hooks, signing, external
// diff and fsmonitor are switched off per call, the identity is fixed, and the parent's GIT_*
// variables (a git hook or a worktree could set GIT_DIR) never reach the child.
import { spawnSync } from "node:child_process";
import { join } from "node:path";

/** A full or abbreviated commit id; anything else is refused before git sees it. */
export const SHA = /^[0-9a-f]{7,40}$/;

export interface GitRun {
  ok: boolean;
  status: number | null;
  stdout: string;
  stderr: string;
}

export class Git {
  readonly dir: string;
  readonly binary: string;

  constructor(dir: string, binary = "git") {
    this.dir = dir;
    this.binary = binary;
  }

  /** True when the git binary runs at all. */
  available(): boolean {
    const probe = spawnSync(this.binary, ["--version"], {
      stdio: "ignore",
      windowsHide: true,
      env: this.env(),
    });
    return !probe.error && probe.status === 0;
  }

  private env(): NodeJS.ProcessEnv {
    const env: NodeJS.ProcessEnv = {};
    for (const [key, value] of Object.entries(process.env)) {
      if (!key.toUpperCase().startsWith("GIT_")) env[key] = value;
    }
    env.GIT_TERMINAL_PROMPT = "0";
    env.GIT_OPTIONAL_LOCKS = "0";
    env.GIT_CONFIG_NOSYSTEM = "1";
    // The learner's own ~/.gitconfig (and the XDG one) is not read either (WR-04): settings such as
    // diff.noprefix or revert.reference change the output the record and revert parse. Git for
    // Windows maps "/dev/null" to its null device ("\\.\nul" from os.devNull is refused).
    env.GIT_CONFIG_GLOBAL = "/dev/null";
    return env;
  }

  /** Run one git command in the folder. Never throws; `ok` is false on any failure. */
  run(args: readonly string[]): GitRun {
    const result = spawnSync(
      this.binary,
      [
        "-C",
        this.dir,
        // A folder that never exists: no hook of any kind runs (T-40-06).
        "-c",
        `core.hooksPath=${join(this.dir, ".git", "libero-no-hooks")}`,
        "-c",
        "core.fsmonitor=false",
        "-c",
        "commit.gpgsign=false",
        "-c",
        "core.autocrlf=false",
        "-c",
        "core.quotepath=false",
        "-c",
        "user.name=Libero",
        "-c",
        "user.email=libero@localhost",
        // Output formats the parsers rely on, whatever the repository config says (WR-04).
        "-c",
        "diff.noprefix=false",
        "-c",
        "diff.mnemonicPrefix=false",
        "-c",
        "revert.reference=false",
        "-c",
        "log.showSignature=false",
        "-c",
        "color.ui=false",
        "--no-pager",
        ...args,
      ],
      { encoding: "utf8", windowsHide: true, env: this.env(), maxBuffer: 4 * 1024 * 1024 },
    );
    return {
      ok: !result.error && result.status === 0,
      status: result.status,
      stdout: result.stdout ?? "",
      stderr: result.stderr ?? "",
    };
  }

  /** The full id of HEAD, or null in a repository without commits. */
  head(): string | null {
    const r = this.run(["rev-parse", "--verify", "--quiet", "HEAD"]);
    const sha = r.stdout.trim();
    return r.ok && /^[0-9a-f]{40}$/.test(sha) ? sha : null;
  }

  /**
   * Commit exactly `files` (relative names inside the folder) with a one-line subject and optional
   * trailer lines. Returns the new commit id, or null when nothing changed or git failed.
   */
  commit(
    files: readonly string[],
    subject: string,
    trailers: readonly string[] = [],
  ): string | null {
    const add = this.run(["add", "--", ...files]);
    if (!add.ok) return null;
    const staged = this.run(["diff", "--cached", "--quiet", "--", ...files]);
    if (staged.status === 0) return null;
    const message = ["-m", oneLine(subject)];
    if (trailers.length > 0) message.push("-m", trailers.map(oneLine).join("\n"));
    const done = this.run(["commit", "-q", "--no-verify", ...message, "--", ...files]);
    return done.ok ? this.head() : null;
  }
}

/** A commit message line: no newlines or control characters, at most 160 characters. */
export function oneLine(text: string): string {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: control characters are the target.
  const flat = text.replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]+/g, " ").trim();
  return flat.length > 160 ? `${flat.slice(0, 157)}...` : flat;
}

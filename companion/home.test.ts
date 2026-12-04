// The companion data folder (ADR 0030, CONTEXT D-04): token, .gitignore and git init.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { initGit, initHome, newToken, TOKEN_PATTERN } from "./home.ts";

const dirs: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "klopp-companion-"));
  dirs.push(dir);
  return join(dir, "home");
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const gitAvailable = spawnSync("git", ["--version"], { stdio: "ignore" }).status === 0;

describe("companion home", () => {
  it("makes a 43-character base64url token from 32 random bytes", () => {
    const a = newToken();
    expect(a).toMatch(TOKEN_PATTERN);
    expect(Buffer.from(a, "base64url")).toHaveLength(32);
    expect(newToken()).not.toBe(a);
  });

  it("creates the folder, the token and a .gitignore that names the token on first run", () => {
    const dir = tempDir();
    const home = initHome(dir, { gitBinary: "git-that-does-not-exist-17" });
    expect(home.created).toBe(true);
    expect(home.token).toMatch(TOKEN_PATTERN);
    expect(readFileSync(join(dir, "token"), "utf8").trim()).toBe(home.token);
    expect(readFileSync(join(dir, ".gitignore"), "utf8").split("\n")).toContain("token");
    expect(home.git).toBe("unavailable");
    expect(existsSync(join(dir, ".git"))).toBe(false);
  });

  it("reads the same token on the next run and does not print it again", () => {
    const dir = tempDir();
    const first = initHome(dir, { gitBinary: "git-that-does-not-exist-17" });
    const second = initHome(dir, { gitBinary: "git-that-does-not-exist-17" });
    expect(second.created).toBe(false);
    expect(second.token).toBe(first.token);
  });

  it("replaces an unreadable token file with a new token", () => {
    const dir = tempDir();
    initHome(dir, { gitBinary: "git-that-does-not-exist-17" });
    writeFileSync(join(dir, "token"), "not a token");
    const again = initHome(dir, { gitBinary: "git-that-does-not-exist-17" });
    expect(again.created).toBe(true);
    expect(again.token).toMatch(TOKEN_PATTERN);
  });

  it.skipIf(!gitAvailable)(
    "initialises its own git repository once, and git ignores the token",
    () => {
      const dir = tempDir();
      const home = initHome(dir);
      expect(home.git).toBe("initialised");
      expect(existsSync(join(dir, ".git"))).toBe(true);
      expect(initGit(dir)).toBe("present");
      const ignored = spawnSync("git", ["check-ignore", "-q", "token"], { cwd: dir });
      expect(ignored.status).toBe(0);
    },
  );
});

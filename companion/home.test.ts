// The companion data folder (ADR 0030, CONTEXT D-04): token, .gitignore and git init.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { HomeError, initGit, initHome, newToken, TOKEN_PATTERN } from "./home.ts";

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

  it("adds the token and the index files to a .gitignore that already exists (WR-07)", () => {
    const dir = tempDir();
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, ".gitignore"), "notes/\n");
    initHome(dir, { gitBinary: "git-that-does-not-exist-17" });
    const lines = readFileSync(join(dir, ".gitignore"), "utf8").split("\n");
    expect(lines).toContain("notes/");
    expect(lines).toContain("token");
    expect(lines).toContain("*.sqlite");
    initHome(dir, { gitBinary: "git-that-does-not-exist-17" });
    const again = readFileSync(join(dir, ".gitignore"), "utf8").split("\n");
    expect(again.filter((l) => l === "token")).toHaveLength(1);
  });

  it("refuses a data folder inside the app repo, and writes nothing there (WR-07)", () => {
    const repo = tempDir();
    const dir = join(repo, "companion-data");
    expect(() => initHome(dir, { gitBinary: "git-that-does-not-exist-17", appRoot: repo })).toThrow(
      HomeError,
    );
    expect(existsSync(join(dir, "token"))).toBe(false);
  });

  it.skipIf(!gitAvailable)(
    "refuses a data folder inside any other git working tree, so no nested repository appears (WR-07)",
    () => {
      const repo = tempDir();
      mkdirSync(repo, { recursive: true });
      expect(spawnSync("git", ["init", "-q", repo]).status).toBe(0);
      const dir = join(repo, "sub", "home");
      expect(() => initHome(dir)).toThrow(HomeError);
      expect(existsSync(join(dir, ".git"))).toBe(false);
      expect(existsSync(join(dir, "token"))).toBe(false);
    },
  );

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

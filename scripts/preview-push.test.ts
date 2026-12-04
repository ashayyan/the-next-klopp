// Stable preview tests (FEED-03): when preview:push refuses, and the exact git push it would run.
// The push itself is never run here.
import { describe, expect, it } from "vitest";
import {
  PREVIEW_BRANCH,
  PREVIEW_URL,
  PROTECTED,
  preflight,
  pushArgs,
  refusal,
} from "./preview-push.ts";

describe("preview:push refusal", () => {
  it("allows a clean work branch", () => {
    expect(refusal("gsd/phase-14-build-feed-and-stable-preview", "")).toBeNull();
    expect(refusal("preview", "\n")).toBeNull();
  });

  it("refuses main and master, however clean", () => {
    expect(refusal("main", "")).toMatch(/HEAD is on main/);
    expect(refusal("master", "")).toMatch(/HEAD is on master/);
  });

  it("refuses a detached HEAD", () => {
    expect(refusal("", "")).toMatch(/detached/);
    expect(refusal("HEAD", "")).toMatch(/detached/);
  });

  it("refuses a dirty tree, tracked or untracked", () => {
    expect(refusal("gsd/x", " M src/a.ts\n")).toMatch(/uncommitted or untracked/);
    expect(refusal("gsd/x", "?? new.ts\n")).toMatch(/uncommitted or untracked/);
  });

  it("names the one fixed preview address", () => {
    expect(PREVIEW_URL).toBe("https://the-next-klopp-git-preview-ashayyans-projects.vercel.app");
  });
});

describe("preview:push preflight", () => {
  it("refuses when git status fails, even with empty output", () => {
    const why = preflight("gsd/x", { code: 128, out: "" });
    expect(why).toMatch(/git status failed/);
  });

  it("passes a clean tree through to the branch and dirty rules", () => {
    expect(preflight("gsd/x", { code: 0, out: "" })).toBeNull();
    expect(preflight("gsd/x", { code: 0, out: " M a.ts\n" })).toMatch(/uncommitted or untracked/);
    expect(preflight("main", { code: 0, out: "" })).toMatch(/HEAD is on main/);
    expect(preflight("", { code: 0, out: "" })).toMatch(/detached/);
  });
});

describe("preview:push git push arguments", () => {
  it("pushes HEAD to exactly refs/heads/preview on origin, nothing else", () => {
    expect(pushArgs()).toEqual(["push", "--force", "origin", "HEAD:refs/heads/preview"]);
  });

  it("never names main or master, and has a single refspec", () => {
    const args = pushArgs();
    for (const name of PROTECTED) expect(args.join(" ")).not.toMatch(new RegExp(`\\b${name}\\b`));
    expect(args.slice(args.indexOf("origin") + 1)).toHaveLength(1);
    expect(args).not.toContain("--mirror");
    expect(args).not.toContain("--all");
    expect(args).not.toContain("--delete");
  });

  it("keeps the preview branch outside the protected set", () => {
    expect(PREVIEW_BRANCH).toBe("preview");
    expect(PROTECTED.has(PREVIEW_BRANCH)).toBe(false);
    expect(PROTECTED.has("main")).toBe(true);
    expect(PROTECTED.has("master")).toBe(true);
  });
});

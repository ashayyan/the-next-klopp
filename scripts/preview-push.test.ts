// Stable preview tests (FEED-03): when preview:push refuses. The push itself is never run here.
import { describe, expect, it } from "vitest";
import { PREVIEW_URL, refusal } from "./preview-push.ts";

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

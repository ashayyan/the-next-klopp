// The lesson walker: one spec reads content/lesson-manifest.json and walks every fixture and every
// shippable or shipped lesson on the fixtures build (dist-walker/, built by
// `node scripts/content/build-fixtures.ts`). Never 5173 (the learner's dev server) or 4173 (the
// study preview). The main playwright.config.ts ignores tests/walker/**.
//
// Port and server reuse (13-01, the parallel-worktree hazard):
//   WALKER_PORT   the preview port, 4174 by default; must be one of WALKER_PORTS (4174 to 4189), the
//                 only ports on which the fixtures build's walker hooks seed a profile.
//   WALKER_REUSE  "1" reuses a server already listening on that port. Off by default: a server left
//                 running by another worktree would otherwise be tested in place of this one's build.
// CI sets neither, so it keeps port 4174 and always starts its own server.
//
// Projects:
//   desktop  every walker spec at the default desktop viewport with a mouse (as before 13-01).
//   touch-*  the touch walk (tests/walker/touch.spec.ts) on phones with `hasTouch` and `isMobile`:
//            320, 375 and 430 px wide and one landscape phone (PH-01).
import { defineConfig } from "@playwright/test";
import { WALKER_PORTS } from "./src/progress/walkerPorts.ts";
import { WALKER_FEEDBACK_DIR } from "./tests/walker/feedback-dir.ts";

const ci = Boolean(process.env.CI);
const port = process.env.WALKER_PORT ?? "4174";
if (!WALKER_PORTS.has(port)) {
  throw new Error(
    `WALKER_PORT=${port} is not a walker port; use one of ${[...WALKER_PORTS].join(", ")}`,
  );
}
const baseURL = `http://localhost:${port}`;
const reuse = !ci && process.env.WALKER_REUSE === "1";

/** A phone in a touch project: touch events, the mobile viewport meta honoured, a 2x screen. */
function phone(width: number, height: number) {
  return { viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
}

export default defineConfig({
  testDir: "tests/walker",
  // Kept apart from test-results/playwright (main config) and test-results/review (review:screens).
  outputDir: "test-results/walker",
  // One worker per CI shard; the shards are the parallelism (ADR 0025).
  workers: ci ? 1 : undefined,
  retries: 0,
  // CI runs the walker in four shards (ADR 0025); each shard writes a blob report to blob-report/.
  reporter: ci ? [["list"], ["blob"]] : "list",
  use: {
    baseURL,
    // CI uses the Playwright image's own Chromium; locally the installed Chrome is used.
    channel: ci ? undefined : (process.env.REVIEW_CHANNEL ?? "chrome"),
  },
  projects: [
    { name: "desktop", testIgnore: ["touch.spec.ts"] },
    { name: "touch-320", testMatch: ["touch.spec.ts"], use: phone(320, 640) },
    { name: "touch-375", testMatch: ["touch.spec.ts"], use: phone(375, 812) },
    { name: "touch-430", testMatch: ["touch.spec.ts"], use: phone(430, 932) },
    { name: "touch-landscape", testMatch: ["touch.spec.ts"], use: phone(844, 390) },
  ],
  webServer: {
    command: `node node_modules/vite/bin/vite.js preview --outDir dist-walker --port ${port} --strictPort --bypass-lock`,
    url: `${baseURL}/`,
    // The preview writes confusion notes here, never into the learner's real feedback/ folder.
    env: { TNK_FEEDBACK_DIR: WALKER_FEEDBACK_DIR },
    reuseExistingServer: reuse,
    timeout: 120_000,
  },
});

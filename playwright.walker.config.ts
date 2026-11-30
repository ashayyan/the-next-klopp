// The lesson walker: one spec reads content/lesson-manifest.json and walks every fixture and every
// shippable or shipped lesson on the fixtures build (dist-walker/, built by
// `node scripts/content/build-fixtures.ts`). Port 4174 only: never 5173 (the learner's dev server)
// or 4173 (the study preview). The main playwright.config.ts ignores tests/walker/**.
import { defineConfig } from "@playwright/test";
import { WALKER_FEEDBACK_DIR } from "./tests/walker/feedback-dir.ts";

const ci = Boolean(process.env.CI);
const baseURL = "http://localhost:4174";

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
  webServer: {
    command:
      "node node_modules/vite/bin/vite.js preview --outDir dist-walker --port 4174 --strictPort --bypass-lock",
    url: `${baseURL}/`,
    // The preview writes confusion notes here, never into the learner's real feedback/ folder.
    env: { TNK_FEEDBACK_DIR: WALKER_FEEDBACK_DIR },
    reuseExistingServer: !ci,
    timeout: 120_000,
  },
});

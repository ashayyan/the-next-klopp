// The build feed `/whats-new` (FEED-01, FEED-02). Runs on the fixtures build on port 4174 only (never
// 5173). The feed is the real content/whats-new.json: the page shows where the build is, each entry's
// kind and atom id, and a deep link that opens inside the app. The learner's own line ("N chapters are
// ready for you") is read from the progress store after the first render.
import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { expectNoAxeViolations } from "./passes.ts";

const ARTICLE = "main#content article";

// The roadmap source of truth, read at test time: done = status "complete", total = every phase.
const { phases } = JSON.parse(readFileSync("docs/coverage/phases.json", "utf8")) as {
  phases: { status?: string }[];
};
const PHASES_DONE = phases.filter((p) => p.status === "complete").length;
const PHASES_TOTAL = phases.length;

test.describe("the build feed", () => {
  test("whats-new: the build position, the next atoms and the learner's own line show", async ({
    page,
  }) => {
    await page.goto("/whats-new");
    await expect(page.locator("h1")).toHaveText("What’s new");
    const position = page.locator('section[aria-labelledby="build-position"]');
    await expect(position.getByRole("heading", { name: "Where the build is" })).toBeVisible();
    const count = position.locator("p", { hasText: /phases done\./ }).first();
    await expect(count).toHaveText(/^\d+ of \d+ phases done\.$/);
    await expect(count).toHaveText(`${PHASES_DONE} of ${PHASES_TOTAL} phases done.`);
    await expect(position.locator("li")).toHaveCount(3);
    // A fresh profile has finished no wrap-up, so the build's chapters are ahead of the learner.
    await expect(position).toContainText(/\d+ chapters? (is|are) ready for you in this build\./);
    await expect(position).not.toContainText(/behind|overdue|missed/i);
  });

  test("whats-new: an entry shows its kind, atom id and a deep link that opens in the app", async ({
    page,
  }) => {
    await page.goto("/whats-new");
    const article = page.locator(ARTICLE, { hasText: "Track 1, Chapter 1: The pitch is ready" });
    await expect(article.getByText("Chapter", { exact: true })).toBeVisible();
    await expect(article.locator("span.font-mono", { hasText: "T01.1.1" })).toBeVisible();
    await article.getByRole("link", { name: /^Go to \/tracks\/t01-the-game\/part-a$/ }).click();
    await expect(page).toHaveURL(/\/tracks\/t01-the-game\/part-a$/);
    await expect(page.locator("h1")).toBeVisible();
  });

  test("whats-new: every deep link is an internal path", async ({ page }) => {
    await page.goto("/whats-new");
    await expect(page.locator(ARTICLE).first()).toBeVisible();
    const hrefs = await page
      .locator(`${ARTICLE} a[href]`)
      .evaluateAll((links) => links.map((a) => a.getAttribute("href") ?? ""));
    expect(hrefs.length).toBeGreaterThan(3);
    for (const href of hrefs) expect(href).toMatch(/^\/(?!\/)/);
  });

  test("whats-new: no accessibility violations", async ({ page }) => {
    await page.goto("/whats-new");
    await expect(page.locator("h1")).toHaveText("What’s new");
    await expectNoAxeViolations(page, "/whats-new");
  });
});

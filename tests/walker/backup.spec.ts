// PROG-01 (Success Criterion 3): progress exported on /progress imports into a fresh browser profile
// and the lesson resumes at its saved screen. A second browser context stands in for the fresh
// profile: it has its own IndexedDB. Runs on the fixtures build on port 4174 only (never 5173).
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { walkedLessons } from "./manifest.ts";

const lesson = walkedLessons().find((l) => l.id === "fx-pitch-tools");
const hook = lesson?.steps.find((s) => s.id === "hook-the-grid");
const see = lesson?.steps.find((s) => s.id === "see-the-pitch");
const predict = lesson?.steps.find((s) => s.id === "predict-the-area");

const route = "/learn/fx-pitch-tools";

/** The step id saved for fx-pitch-tools in IndexedDB `tnk`, or null while it is absent. */
function savedStep(page: Page): Promise<string | null> {
  return page.evaluate(
    () =>
      new Promise<string | null>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve(null);
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains("lessonProgress")) {
            db.close();
            resolve(null);
            return;
          }
          const get = db
            .transaction("lessonProgress", "readonly")
            .objectStore("lessonProgress")
            .get("fx-pitch-tools");
          get.onsuccess = () => {
            db.close();
            resolve((get.result as { stepId?: string } | undefined)?.stepId ?? null);
          };
          get.onerror = () => {
            db.close();
            resolve(null);
          };
        };
      }),
  );
}

/** Open `url` on the fixtures build and wait until the seed and clock hooks have finished. */
async function openSeeded(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
}

test.describe("backup", () => {
  test.beforeAll(() => {
    expect(hook?.heading, "manifest heading of hook-the-grid").toBeTruthy();
    expect(see?.heading, "manifest heading of see-the-pitch").toBeTruthy();
    expect(predict?.heading, "manifest heading of predict-the-area").toBeTruthy();
  });

  test("export then import restores every table", async ({ browser, baseURL }, testInfo) => {
    // Context A: one lesson screen forward, then export from /progress.
    const contextA = await browser.newContext({ baseURL: baseURL ?? undefined });
    const a = await contextA.newPage();
    await a.goto(`${route}?step=hook-the-grid`);
    await a.locator('main [data-variant="primary"]').click();
    await expect(a.locator("[data-lesson-step] h2").first()).toHaveText(see?.heading ?? "");
    await expect.poll(() => savedStep(a)).toBe("see-the-pitch");

    await a.goto("/progress");
    await expect(a.getByRole("heading", { level: 1, name: "Your progress" })).toBeVisible();
    await expect(a.locator("[data-backup-last]")).toHaveText("No backup yet.");
    const [download] = await Promise.all([
      a.waitForEvent("download"),
      a.getByRole("button", { name: "Export progress" }).click(),
    ]);
    expect(download.suggestedFilename()).toMatch(
      /^the-next-klopp-progress-\d{4}-\d{2}-\d{2}\.json$/,
    );
    const file = join(testInfo.outputDir, download.suggestedFilename());
    await download.saveAs(file);
    await expect(a.getByText("Progress exported.")).toBeVisible();
    await expect(a.locator("[data-backup-last]")).toHaveText(/^Last backup: \d{1,2} \w+ \d{4}$/);
    await contextA.close();

    // Context B: a fresh profile with nothing stored imports the file. Nothing is replaced, so it
    // applies at once with no dialog: one tap on the phone (PH-05).
    const contextB = await browser.newContext({ baseURL: baseURL ?? undefined });
    const b = await contextB.newPage();
    await b.goto("/progress");
    await expect(b.locator("[data-backup-last]")).toHaveText("No backup yet.");
    await b.locator("[data-import-input]").setInputFiles(file);
    await expect(b.getByText("Progress imported: 1 lesson, 0 review cards.")).toBeVisible();
    await expect(b.getByRole("alertdialog")).toHaveCount(0);
    // Focus goes to the page heading, and the page shows the imported date.
    await expect(b.getByRole("heading", { level: 1, name: "Your progress" })).toBeFocused();
    await expect(b.locator("[data-backup-last]")).toHaveText(/^Last backup: \d{1,2} \w+ \d{4}$/);
    await expect.poll(() => savedStep(b)).toBe("see-the-pitch");

    // The same file again: this browser now holds progress, so the confirmation asks first.
    await b.locator("[data-import-input]").setInputFiles(file);
    const dialog = b.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: "Replace your progress with this file?" }),
    ).toBeVisible();
    await expect(dialog).toContainText(
      "It holds 1 lesson in progress or finished, 0 review cards, 0 notes and 0 confusion notes.",
    );
    await expect(dialog).toContainText("Importing replaces everything stored in this browser now.");
    await expect(dialog.getByRole("button", { name: "Keep my progress" })).toBeFocused();

    await dialog.getByRole("button", { name: "Replace with this file" }).click();
    await expect(dialog).toHaveCount(0);
    // Focus goes to the page heading once the dialog is gone.
    await expect(b.getByRole("heading", { level: 1, name: "Your progress" })).toBeFocused();
    await expect.poll(() => savedStep(b)).toBe("see-the-pitch");

    // The imported lesson resumes at its saved screen.
    await b.goto(route);
    await expect(b.locator("[data-lesson-step] h2").first()).toHaveText(see?.heading ?? "");
    await contextB.close();
  });

  test("Keep my progress changes nothing", async ({ page }) => {
    // Build a file in this profile first, then import it and keep what is stored.
    await page.goto(`${route}?step=hook-the-grid`);
    await page.locator('main [data-variant="primary"]').click();
    await expect.poll(() => savedStep(page)).toBe("see-the-pitch");
    await page.goto("/progress");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export progress" }).click(),
    ]);
    const file = await download.path();
    await page.locator("[data-import-input]").setInputFiles(file);
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Keep my progress" }).click();
    await expect(dialog).toHaveCount(0);
    await expect.poll(() => savedStep(page)).toBe("see-the-pitch");
  });

  test("a file that cannot be imported shows its panel and writes nothing", async ({ page }) => {
    await page.goto(`${route}?step=hook-the-grid`);
    await page.locator('main [data-variant="primary"]').click();
    await expect.poll(() => savedStep(page)).toBe("see-the-pitch");
    await page.goto("/progress");
    const input = page.locator("[data-import-input]");
    const panel = page.locator("[data-status-panel][data-tone='danger']");

    const send = (text: string) =>
      input.setInputFiles({
        name: "progress.json",
        mimeType: "application/json",
        buffer: Buffer.from(text),
      });

    await send("this is not json");
    await expect(panel.getByRole("heading", { name: "This file can’t be imported" })).toBeVisible();
    await expect(panel).toContainText(
      "It isn’t a The Next Klopp progress export. Pick a file saved with Export progress.",
    );

    const meta = (version: number) => ({
      formatName: "dexie",
      formatVersion: 1,
      meta: {
        format: "tnk-progress",
        exportSchemaVersion: version,
        appVersion: "0",
        exportedAt: "2026-03-02T10:00:00.000Z",
      },
      data: { databaseName: "tnk", databaseVersion: 1, tables: [], data: [] },
    });
    await send(JSON.stringify(meta(2)));
    await expect(panel).toContainText(
      "It comes from a newer version of the app. Update the app, then import again.",
    );

    const damaged = meta(1);
    (damaged.data.data as unknown[]).push({
      tableName: "attempts",
      inbound: true,
      rows: [
        {
          kind: "quiz",
          lessonId: "a",
          skills: [],
          correct: true,
          ms: 1,
          at: "2026-03-02T10:00:00.000Z",
          streakDays: 3,
        },
      ],
    });
    await send(JSON.stringify(damaged));
    await expect(panel).toContainText(
      'Part of it is damaged (attempts: row 1, Unrecognized key: "streakDays").',
    );
    await expect(panel).toContainText("Nothing was changed.");

    // No dialog opened, and the stored progress is untouched.
    await expect(page.getByRole("alertdialog")).toHaveCount(0);
    await expect.poll(() => savedStep(page)).toBe("see-the-pitch");
  });

  test("the app bar links to Progress from 768 px and the Menu lists it below", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1024, height: 800 });
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link")).toHaveText([
      "Tracks",
      "Watch Gym",
      "Progress",
      "What’s new",
    ]);
    await nav.getByRole("link", { name: "Progress" }).click();
    await expect(page).toHaveURL(/\/progress$/);
    await expect(page.getByRole("link", { name: "Progress", exact: true })).toHaveAttribute(
      "aria-current",
      "page",
    );

    await page.setViewportSize({ width: 375, height: 800 });
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(
      page
        .getByRole("menuitem")
        .filter({ hasText: /^(Home|Tracks|Watch Gym|Progress|What.s new)$/ }),
    ).toHaveText(["Home", "Tracks", "Watch Gym", "Progress", "What’s new"]);
  });

  test("seed: ?tnk-profile=mid-lesson opens the saved screen", async ({ page }) => {
    await openSeeded(page, "/?tnk-profile=mid-lesson");
    await page.goto(route);
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(predict?.heading ?? "");
    await expect(page.locator("[data-resume-note]")).toContainText("Picked up where you left off.");
    await expect.poll(() => savedStep(page)).toBe("predict-the-area");
  });

  test("seed: the parameters are removed after seeding", async ({ page }) => {
    await openSeeded(page, "/?tnk-profile=mid-lesson&tnk-now=2026-12-01T09:00:00.000Z");
    await expect.poll(() => new URL(page.url()).search).toBe("");
    expect(new URL(page.url()).pathname).toBe("/");
    // The seeded screen is there, and a reload of the cleaned address does not seed it again.
    await expect.poll(() => savedStep(page)).toBe("predict-the-area");
    await page.goto(`${route}?step=hook-the-grid`);
    await page.locator('main [data-variant="primary"]').click();
    await expect.poll(() => savedStep(page)).toBe("see-the-pitch");
    await page.goBack();
    await page.reload();
    await expect.poll(() => savedStep(page)).toBe("see-the-pitch");
  });

  test("hooks: an unknown profile name leaves storage empty", async ({ page }) => {
    await openSeeded(page, "/?tnk-profile=no-such-profile");
    expect(new URL(page.url()).search).toBe("");
    await expect.poll(() => savedStep(page)).toBeNull();
  });

  test("hooks: tnk-now fixes the clock for the backup line and the file name", async ({ page }) => {
    await openSeeded(page, "/progress?tnk-now=2026-12-01T11:00:00.000Z");
    await expect(page.locator("[data-backup-last]")).toHaveText("No backup yet.");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Export progress" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("the-next-klopp-progress-2026-12-01.json");
    await expect(page.locator("[data-backup-last]")).toHaveText("Last backup: 1 December 2026");
    // The date is kept for the tab: a later page of the same tab still reads it.
    await page.goto("/progress");
    await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
    await expect(page.locator("[data-backup-last]")).toHaveText("Last backup: 1 December 2026");
  });
});

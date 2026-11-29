// LRN-06: "I'm confused here" saves a note with its exact location and the note reaches the local
// feedback file the build agents read (06-04). The walker's preview server writes to a temp folder
// (TNK_FEEDBACK_DIR, tests/walker/feedback-dir.ts), and every test checks the learner's real
// `feedback/` folder is untouched. Port 4174 only.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { WALKER_FEEDBACK_DIR } from "./feedback-dir.ts";

const REAL_FEEDBACK_DIR = join(process.cwd(), "feedback");

interface FeedbackLine {
  route: string;
  lessonId?: string;
  stepId?: string;
  stage?: string;
  interactionId?: string;
  sceneT?: number;
  focus: boolean;
  theme: string;
  viewportWidth: number;
  appVersion: string;
  note: string;
}

/** File names and sizes of a folder, so a change shows even when a file only grows. */
function listing(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .sort()
    .map((name) => `${name}:${statSync(join(dir, name)).size}`);
}

/** Every JSON line in the walker's temp feedback folder. */
function savedLines(): FeedbackLine[] {
  if (!existsSync(WALKER_FEEDBACK_DIR)) return [];
  return readdirSync(WALKER_FEEDBACK_DIR)
    .filter((name) => /^\d{4}-\d{2}\.jsonl$/.test(name))
    .flatMap((name) =>
      readFileSync(join(WALKER_FEEDBACK_DIR, name), "utf8")
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map((line) => JSON.parse(line) as FeedbackLine),
    );
}

/** Notes of the Dexie `feedback` table in this browser profile. */
function dexieNotes(page: Page): Promise<string[]> {
  return page.evaluate(
    () =>
      new Promise<string[]>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve([]);
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains("feedback")) {
            db.close();
            resolve([]);
            return;
          }
          const all = db.transaction("feedback", "readonly").objectStore("feedback").getAll();
          all.onsuccess = () => {
            db.close();
            resolve((all.result as { note: string }[]).map((row) => row.note));
          };
          all.onerror = () => {
            db.close();
            resolve([]);
          };
        };
      }),
  );
}

async function openSeeded(page: Page, url: string): Promise<void> {
  await page.goto(url);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
}

const trigger = (page: Page) => page.getByRole("button", { name: "I'm confused here" });

/** The D-22 fields a line may carry; anything else would be personal or unplanned data. */
const ALLOWED_KEYS = new Set([
  "appVersion",
  "createdAt",
  "focus",
  "id",
  "interactionId",
  "lessonId",
  "lessonVersion",
  "note",
  "route",
  "sceneT",
  "stage",
  "stepId",
  "theme",
  "viewportWidth",
]);

test.describe("confused", () => {
  // One worker: the tests share the temp folder.
  test.describe.configure({ mode: "serial" });
  let realBefore: string[] = [];

  test.beforeAll(() => {
    rmSync(WALKER_FEEDBACK_DIR, { recursive: true, force: true });
    mkdirSync(WALKER_FEEDBACK_DIR, { recursive: true });
    realBefore = listing(REAL_FEEDBACK_DIR);
  });

  test.afterEach(() => {
    expect(listing(REAL_FEEDBACK_DIR), "the real feedback/ folder is untouched").toEqual(
      realBefore,
    );
  });

  test("confused: a lesson note reaches the feedback file", async ({ page }) => {
    const note = `walker lesson note ${Date.now()}`;
    await openSeeded(page, "/learn/fx-pitch-tools?step=see-the-pitch");
    await expect(trigger(page)).toHaveCount(1);
    await trigger(page).click();
    await expect(page.getByRole("heading", { name: "What's confusing here?" })).toBeVisible();
    await expect(
      page.getByText("Saved on this computer for the build team to read."),
    ).toBeVisible();
    await page.getByLabel("Note (optional)").fill(note);
    await page.getByRole("button", { name: "Save note" }).click();

    await expect(page.getByText("Note saved on this computer.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "What's confusing here?" })).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
    await expect.poll(() => dexieNotes(page)).toContain(note);

    await expect
      .poll(() => savedLines().filter((line) => line.note === note).length, { timeout: 10_000 })
      .toBe(1);
    const line = savedLines().find((l) => l.note === note);
    expect(line).toMatchObject({
      route: "/learn/fx-pitch-tools",
      lessonId: "fx-pitch-tools",
      stepId: "see-the-pitch",
      stage: "see",
      focus: false,
    });
    expect(line?.viewportWidth).toBeGreaterThan(0);
    expect(line?.appVersion).not.toBe("");
    for (const key of Object.keys(line ?? {})) {
      expect(ALLOWED_KEYS.has(key), `"${key}" is a D-22 field`).toBe(true);
    }
    expect(line?.sceneT, "no scene is playing on this screen").toBeUndefined();

    // On a screen with a scene the note also records the scene time and the interaction.
    const sceneNote = `walker scene note ${Date.now()}`;
    await openSeeded(page, "/learn/fx-a-goal-in-ten-actions?step=see-the-chain");
    await expect(page.locator("[data-scene-playback=ready]")).toBeVisible();
    await trigger(page).click();
    await page.getByLabel("Note (optional)").fill(sceneNote);
    await page.getByRole("button", { name: "Save note" }).click();
    await expect
      .poll(() => savedLines().filter((l) => l.note === sceneNote).length, { timeout: 10_000 })
      .toBe(1);
    const sceneLine = savedLines().find((l) => l.note === sceneNote);
    expect(sceneLine?.interactionId).toBe("scene-playback");
    expect(sceneLine?.sceneT).toBeGreaterThanOrEqual(0);
  });

  test("confused: a shell page note", async ({ page }) => {
    const note = `walker shell note ${Date.now()}`;
    await openSeeded(page, "/tracks");
    await trigger(page).click();
    await page.getByLabel("Note (optional)").fill(note);
    await page.getByRole("button", { name: "Save note" }).click();
    await expect(page.getByText("Note saved on this computer.")).toBeVisible();
    await expect(trigger(page)).toBeFocused();

    await expect
      .poll(() => savedLines().filter((line) => line.note === note).length, { timeout: 10_000 })
      .toBe(1);
    const line = savedLines().find((l) => l.note === note);
    expect(line?.route).toBe("/tracks");
    expect(line?.stepId).toBeUndefined();
    expect(line?.lessonId).toBeUndefined();

    // An empty field still saves the location.
    await trigger(page).click();
    await page.getByRole("button", { name: "Save note" }).click();
    await expect
      .poll(() => savedLines().filter((l) => l.route === "/tracks" && l.note === "").length, {
        timeout: 10_000,
      })
      .toBe(1);
  });

  test("confused: the bar at 320", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await openSeeded(page, "/tracks");
    const button = trigger(page);
    await expect(button).toHaveAttribute("aria-label", "I'm confused here");
    const box = await button.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.width ?? 0).toBeLessThan(45);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    // 44 px wide: the icon alone, the words are only in the name.

    await button.click();
    const popup = page.getByRole("dialog");
    await expect(popup).toBeVisible();
    const popupBox = await popup.boundingBox();
    expect(popupBox?.x ?? -1).toBeGreaterThanOrEqual(0);
    expect((popupBox?.x ?? 0) + (popupBox?.width ?? 0)).toBeLessThanOrEqual(320);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "no sideways scroll with the popover open").toBeLessThanOrEqual(0);

    // The field stops at 1,000 characters and counts down from 900.
    const field = page.getByLabel("Note (optional)");
    await expect(field).toHaveAttribute("maxlength", "1000");
    await field.fill("x".repeat(950));
    await expect(page.getByText("50 characters left")).toBeVisible();
    // Escape keeps the typed text for this screen; only a save clears it.
    await page.keyboard.press("Escape");
    await expect(popup).toHaveCount(0);
    await button.click();
    await expect(page.getByLabel("Note (optional)")).toHaveValue("x".repeat(950));
  });
});

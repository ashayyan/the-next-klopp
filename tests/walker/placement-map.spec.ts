// Start Here placement, pitch items, finishing a part and the map (07-05, T0-02). Fixtures build on
// port 4174 only (never 5173). Titles start "placement:" so `npm run e2e -- -g "placement"` runs them.
import { expect, type Page, test } from "@playwright/test";
import { CELL_COLUMNS, CELL_ROWS } from "../../src/interactions/tap-pitch/cells.ts";
import { pickWithKeyboard } from "../oracles/tap-pitch.ts";
import { keyboardDriver } from "./drivers.ts";
import { expectNoAxeViolations } from "./passes.ts";

const PART = "/start/placement/the-game";
const INTRO = "/start/placement";
const MAP = "/start/placement/map";
const NOW = "2026-12-10T06:00:00.000Z";
const FEEDBACK = "[data-placement-feedback]";
const PRIMARY = "[data-primary]";
const CONFIDENCE = "[data-confidence-row]";

test.use({ timezoneId: "Asia/Riyadh" });

/** Every row of one table of IndexedDB `tnk`. */
function rows<T>(page: Page, table: string): Promise<T[]> {
  return page.evaluate(
    (name) =>
      new Promise<unknown[]>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve([]);
        open.onsuccess = () => {
          const db = open.result;
          const all = db.transaction(name, "readonly").objectStore(name).getAll();
          all.onsuccess = () => {
            db.close();
            resolve(all.result);
          };
          all.onerror = () => {
            db.close();
            resolve([]);
          };
        };
      }),
    table,
  ) as Promise<T[]>;
}

interface AttemptRow {
  kind: string;
  itemId?: string;
  confidence?: string | null;
}
interface SettingRow {
  key: string;
  value: { parts?: Record<string, { status: string }> };
}

/** Open the app with the clock fixed (and a synthetic profile when asked), then go to `path`. */
async function open(page: Page, path = PART, profile?: string): Promise<void> {
  const seed = profile ? `tnk-profile=${profile}&` : "";
  await page.goto(`/?${seed}tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await page.goto(path);
}

/** Answer `count` questions with "Not sure yet", which works for a choice and a pitch item, and move on. */
async function skipQuestions(page: Page, count: number): Promise<void> {
  for (let n = 0; n < count; n += 1) {
    await page.locator("[data-not-sure]").click();
    await expect(page.locator(FEEDBACK)).toBeVisible();
    await page.locator(PRIMARY).click();
  }
}

async function answer(page: Page, optionId: string, confidence: "sure" | "guess") {
  await page.locator(`[data-quiz-option="${optionId}"]`).click();
  await page.locator(`[data-confidence="${confidence}"]`).click();
  await expect(page.locator(FEEDBACK)).toBeVisible();
}

test.describe("placement: pitch items, finishing and the map", () => {
  test("placement: a pitch item is answered by pointer, then confidence, then the reveal", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page);
    await skipQuestions(page, 2);
    await expect(page.locator("[data-placement-position]")).toHaveText(
      "Part 1: The game. Question 3 of 6.",
    );
    await expect(page.locator(CONFIDENCE)).toHaveCount(0);
    await expect(page.locator("[data-not-sure]")).toBeVisible();
    // Tap the attacking end of the board, the offside zone of the question.
    const board = page.locator("[data-tap-board] svg").first();
    await expect(board).toBeVisible();
    const box = await board.boundingBox();
    expect(box).toBeTruthy();
    if (!box) return;
    await page.mouse.click(box.x + box.width * 0.93, box.y + box.height * 0.5);
    await expect(page.locator(CONFIDENCE)).toBeVisible();
    await expect(page.locator(FEEDBACK)).toHaveCount(0);
    await page.locator('[data-confidence="sure"]').click();
    await expect(page.locator(FEEDBACK)).toBeVisible();
    await expect(page.locator('[data-feedback-line="3"]')).toContainText("You’ll meet this in:");
    await expect(page.locator(PRIMARY)).toHaveCount(1);
    const stored = (await rows<AttemptRow>(page, "attempts")).filter(
      (r) => r.itemId === "offside-zone-tap",
    );
    expect(stored).toHaveLength(1);
    expect(stored[0]?.confidence).toBe("sure");
  });

  test("placement: the text version of a pitch item is answered with the keyboard alone", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, `${PART}?fallback=1`);
    await skipQuestions(page, 2);
    const d = keyboardDriver(page);
    const root = page.locator('[data-tap-pitch][data-version="text"]');
    await expect(root).toBeVisible();
    await pickWithKeyboard(
      d,
      root.getByRole("combobox", { name: "Area along the pitch", exact: true }),
      CELL_COLUMNS[CELL_COLUMNS.length - 1] ?? "",
      CELL_COLUMNS.length,
    );
    await pickWithKeyboard(
      d,
      root.getByRole("combobox", { name: "Side", exact: true }),
      CELL_ROWS[1] ?? "",
      CELL_ROWS.length,
    );
    await d.tabTo(page.locator('[data-confidence="guess"]'));
    await d.press("Enter");
    await expect(page.locator(FEEDBACK)).toBeVisible();
    await expect(page.locator(FEEDBACK)).toHaveAttribute("data-placement-feedback", /^[GW]$/);
  });

  test("placement: finishing part 1 opens the map with the status line and no number of right answers", async ({
    page,
  }) => {
    await open(page);
    await skipQuestions(page, 5);
    await page.locator("[data-not-sure]").click();
    await expect(page.locator(FEEDBACK)).toBeVisible();
    await expect(page.locator(PRIMARY)).toHaveText("Finish this part");
    await page.locator(PRIMARY).click();

    await expect(page).toHaveURL(/\/start\/placement\/map$/);
    await expect(page.locator("[data-map-status]")).toHaveText(
      "Part 1 done. Your map now includes it.",
    );
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your starting-point map");
    await expect(page.locator(PRIMARY)).toHaveCount(1);
    await expect(page.locator(PRIMARY)).toHaveText("Start part 2: Space and phases");
    await expect(page.locator('[data-concept="pitch-dimensions"]')).toHaveAttribute(
      "data-state",
      "new",
    );
    await expect(page.locator('[data-concept="half-spaces"]')).toHaveAttribute(
      "data-state",
      "not-checked",
    );
    await expect(page.getByRole("link", { name: "Take part 1 again" })).toBeVisible();
    // No number beside a state and no count of right answers anywhere in the lanes.
    // biome-ignore lint/performance/useDomNodeTextContent: the text a learner can see, not the DOM text
    const text = await page.locator("main").innerText();
    expect(text).not.toMatch(/\d+\s*(%|of\b|correct|right|known|shaky)/i);
    for (const row of await page.locator("[data-concept]").allInnerTexts()) {
      expect(row).not.toMatch(/\d/);
    }
    const settings = (await rows<SettingRow>(page, "settings")).find((r) => r.key === "placement");
    expect(settings?.value.parts?.["the-game"]).toMatchObject({ status: "finished" });
  });

  test("placement: an unvisited map says it appears after the first part and offers part 1", async ({
    page,
  }) => {
    await open(page, MAP);
    await expect(page.locator("[data-map-empty]")).toContainText(
      "Your map appears after your first part. It takes about 3 minutes.",
    );
    await expect(page.locator(PRIMARY)).toHaveText("Start part 1: The game");
    await expectNoAxeViolations(page, "placement empty map");
  });

  test("placement: the placement-mid profile resumes part 1 at question 4", async ({ page }) => {
    await open(page, PART, "placement-mid");
    await expect(page.locator("[data-placement-position]")).toHaveText(
      "Part 1: The game. Question 4 of 6.",
    );
    await expect(page.getByText("Picked up where you left off.")).toBeVisible();
    await expect(page.locator(PRIMARY)).toHaveCount(0);
    await page.getByRole("link", { name: "Stop for now" }).click();
    await expect(page.locator(PRIMARY)).toHaveText("Resume part 1: The game");
    await page.goto(INTRO);
    await expect(page.locator("[data-list-row=link]").first()).toContainText("In progress");
  });

  test("placement: axe passes on the finished map at 375 and 1440, with one primary", async ({
    browser,
    baseURL,
  }) => {
    for (const width of [375, 1440]) {
      const context = await browser.newContext({
        baseURL,
        timezoneId: "Asia/Riyadh",
        viewport: { width, height: 900 },
      });
      const page = await context.newPage();
      try {
        await open(page);
        await skipQuestions(page, 5);
        await page.locator("[data-not-sure]").click();
        await expect(page.locator(FEEDBACK)).toBeVisible();
        await page.locator(PRIMARY).click();
        await expect(page).toHaveURL(/\/start\/placement\/map$/);
        await expect(page.locator("[data-lane]").first()).toBeVisible();
        await expect(page.locator(PRIMARY)).toHaveCount(1);
        await expectNoAxeViolations(page, `placement map at ${width}`);
      } finally {
        await context.close();
      }
    }
  });

  test("placement: axe passes on each feedback case (correct, not quite, common mix-up, not sure yet) at 375", async ({
    browser,
    baseURL,
  }) => {
    const cases: [string, (page: Page) => Promise<void>][] = [
      ["S", (page) => answer(page, "b", "sure")],
      ["W", (page) => answer(page, "a", "guess")],
      ["M", (page) => answer(page, "a", "sure")],
      ["N", (page) => page.locator("[data-not-sure]").click()],
    ];
    for (const [cell, act] of cases) {
      const context = await browser.newContext({
        baseURL,
        timezoneId: "Asia/Riyadh",
        viewport: { width: 375, height: 800 },
      });
      const page = await context.newPage();
      try {
        await open(page);
        await act(page);
        await expect(page.locator(FEEDBACK)).toHaveAttribute("data-placement-feedback", cell);
        await expect(page.locator(PRIMARY)).toHaveCount(1);
        await expectNoAxeViolations(page, `placement feedback ${cell} at 375`);
      } finally {
        await context.close();
      }
    }
  });
});

const ROW = '[data-concept="formation-notation"] [data-concept-row]';
const POPOVER = '[data-concept-popover="formation-notation"]';

/** The stored `overrides` of the placement row. */
async function storedOverrides(page: Page): Promise<Record<string, string>> {
  const row = (
    await rows<{ key: string; value: { overrides?: Record<string, string> } }>(page, "settings")
  ).find((r) => r.key === "placement");
  return row?.value.overrides ?? {};
}

test.describe("placement map: concept popover and overrides", () => {
  test("placement map: a row opens its popover with the answers given; I know this saves, closes and keeps focus on the row; Use my answers instead undoes it", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, MAP, "placement-one-part");
    const row = page.locator(ROW);
    await expect(row).toHaveText(/New/);
    await row.click();
    const popover = page.locator(POPOVER);
    await expect(popover).toBeVisible();
    await expect(popover).toContainText("You chose “Forwards in the front line” (Half guessing).");
    await expect(popover).toContainText("You chose “Not sure yet”.");
    await expect(page.getByRole("button", { name: "I know this" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Teach me" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Use my answers instead" })).toHaveCount(0);

    await page.getByRole("button", { name: "I know this" }).click();
    await expect(popover).toHaveCount(0);
    await expect(row).toHaveText("Formation notationKnown (you set this)");
    await expect(row).toBeFocused();
    await expect(page.locator("[data-map-announce]")).toHaveText("Formation notation: Known.");
    expect(await storedOverrides(page)).toEqual({ "formation-notation": "known" });

    await row.click();
    await page.getByRole("button", { name: "Use my answers instead" }).click();
    await expect(row).toHaveText("Formation notationNew");
    await expect(row).toBeFocused();
    expect(await storedOverrides(page)).toEqual({});

    await row.click();
    await page.getByRole("button", { name: "Teach me" }).click();
    await expect(row).toHaveText("Formation notationNew (you set this)");
    expect(await storedOverrides(page)).toEqual({ "formation-notation": "new" });
  });

  test("placement map: a sure mistake adds the calm line, and no other row does", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, MAP, "placement-one-part");
    await page.locator('[data-concept="offside-position"] [data-concept-row]').click();
    await expect(page.locator('[data-concept-popover="offside-position"]')).toContainText(
      "You were sure about this one. Check it in the lesson.",
    );
    await page.keyboard.press("Escape");
    await page.locator(ROW).click();
    await expect(page.locator(POPOVER)).not.toContainText("You were sure about this one");
  });

  test("placement map: keyboard only (Tab, Enter, Escape) opens, sets, undoes and closes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await open(page, MAP, "placement-one-part");
    const d = keyboardDriver(page);
    const row = page.locator(ROW);
    await d.tabTo(row);
    await d.press("Enter");
    await expect(page.locator(POPOVER)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator(POPOVER)).toHaveCount(0);
    await expect(row).toBeFocused();

    await d.press("Enter");
    await d.tabTo(page.getByRole("button", { name: "I know this" }));
    await d.press("Enter");
    await expect(row).toHaveText("Formation notationKnown (you set this)");
    await expect(row).toBeFocused();

    await d.press("Enter");
    await d.tabTo(page.getByRole("button", { name: "Use my answers instead" }));
    await d.press("Enter");
    await expect(row).toHaveText("Formation notationNew");
    await expect(row).toBeFocused();
  });
});

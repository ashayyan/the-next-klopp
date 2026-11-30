// Start Here placement (07-05, T0-02): the part flow on the fixtures build, port 4174 only (never
// 5173). Titles start "placement:" so `npm run e2e -- -g "placement"` runs them all. Every test opens
// a fresh browser context, so IndexedDB starts empty; the stored rows are read raw, as the app wrote them.
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations } from "./passes.ts";

const PART = "/start/placement/the-game";
const NOW = "2026-12-10T06:00:00.000Z";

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
  correct: boolean;
  confidence?: string | null;
  notSureYet?: boolean;
  ms: number;
}
interface SettingRow {
  key: string;
  value: {
    parts?: Record<string, { status: string; attemptNo: number }>;
    latest?: Record<string, { cell: string }>;
  };
}

async function open(page: Page, path = PART): Promise<void> {
  await page.goto(`/?tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await page.goto(path);
  await expect(page.locator("[data-placement-question]")).toBeVisible();
}

const QUESTION = "[data-placement-question]";
const FEEDBACK = "[data-placement-feedback]";
const PRIMARY = "[data-primary]";
const CONFIDENCE = "[data-confidence-row]";

/** Answer the choice question on screen: pick the option, then a confidence. */
async function answer(page: Page, optionId: string, confidence: "sure" | "guess") {
  await page.locator(`[data-quiz-option="${optionId}"]`).click();
  await page.locator(`[data-confidence="${confidence}"]`).click();
  await expect(page.locator(FEEDBACK)).toBeVisible();
}

test.describe("placement: one question", () => {
  test("placement: before a choice there is no primary and no confidence row; the list has three options and Not sure yet", async ({
    page,
  }) => {
    await open(page);
    await expect(page.locator("[data-placement-position]")).toHaveText(
      "Part 1: The game. Question 1 of 6.",
    );
    await expect(page.locator(PRIMARY)).toHaveCount(0);
    await expect(page.locator(CONFIDENCE)).toHaveCount(0);
    await expect(page.locator("[data-choice-list] [role=radio]")).toHaveCount(4);
    await expect(page.locator("[data-not-sure]")).toHaveText("Not sure yet");
    await expect(page.getByRole("link", { name: "Stop for now" })).toBeVisible();
    // The fourth row is the same size as the others.
    const sizes = await page
      .locator("[data-choice-list] [role=radio]")
      .evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().height)));
    expect(new Set(sizes).size).toBe(1);
  });

  test("placement: selecting an option shows the confidence row; sure commits and feedback shows three lines and the two marks", async ({
    page,
  }) => {
    await open(page);
    await page.locator('[data-quiz-option="b"]').click();
    await expect(page.locator(CONFIDENCE)).toBeVisible();
    await expect(page.locator(PRIMARY)).toHaveCount(0);
    await page.locator('[data-confidence="sure"]').click();

    const panel = page.locator(FEEDBACK);
    await expect(panel).toBeVisible();
    await expect(panel).toBeFocused();
    await expect(panel.locator('[data-feedback-line="1"]')).toHaveText("Correct");
    await expect(panel.locator('[data-feedback-line="2"]')).not.toBeEmpty();
    await expect(panel.locator('[data-feedback-line="3"]')).toHaveText(
      "You’ll meet this in: How big is a pitch?.",
    );
    await expect(page.locator('[data-row-marks] [data-mark="yours"]')).toHaveText("Your answer");
    await expect(page.locator('[data-row-marks] [data-mark="answer"]')).toHaveText("The answer");
    await expect(page.locator(PRIMARY)).toHaveCount(1);
    await expect(page.locator(PRIMARY)).toHaveText("Next question");
    await expect(page.locator(CONFIDENCE)).toHaveCount(0);
  });

  test("placement: a confident miss says Common mix-up, with no danger colour anywhere", async ({
    page,
  }) => {
    await open(page);
    await answer(page, "a", "sure");
    await expect(page.locator('[data-feedback-line="1"]')).toHaveText(
      "Common mix-up — here is the answer",
    );
    // No element on the screen is drawn in the danger colour.
    const danger = await page.evaluate(() => {
      const probe = document.createElement("span");
      probe.style.color = "var(--danger)";
      document.body.append(probe);
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return Array.from(document.querySelectorAll("main *")).filter((el) => {
        const s = getComputedStyle(el);
        return s.color === colour || s.borderTopColor === colour || s.backgroundColor === colour;
      }).length;
    });
    expect(danger).toBe(0);
  });

  test("placement: Not sure yet commits at once and skips the confidence row", async ({ page }) => {
    await open(page);
    await page.locator("[data-not-sure]").click();
    await expect(page.locator(FEEDBACK)).toBeVisible();
    await expect(page.locator('[data-feedback-line="1"]')).toHaveText("Here is the answer.");
    await expect(page.locator(CONFIDENCE)).toHaveCount(0);
    const attempts = (await rows<AttemptRow>(page, "attempts")).filter(
      (r) => r.kind === "placement",
    );
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ correct: false, confidence: null, notSureYet: true });
  });

  test("placement: the answer is stored as one attempt row and one settings row, and makes no card", async ({
    page,
  }) => {
    await open(page);
    await answer(page, "b", "sure");
    const attempts = (await rows<AttemptRow>(page, "attempts")).filter(
      (r) => r.kind === "placement",
    );
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      itemId: "pl-standard-pitch-size",
      correct: true,
      confidence: "sure",
      notSureYet: false,
    });
    expect(Number.isInteger(attempts[0]?.ms)).toBe(true);
    const settings = await rows<SettingRow>(page, "settings");
    const placement = settings.find((r) => r.key === "placement");
    expect(placement?.value.parts?.["the-game"]).toMatchObject({
      status: "in-progress",
      attemptNo: 1,
    });
    expect(placement?.value.latest?.["pl-standard-pitch-size"]).toMatchObject({ cell: "S" });
    expect(await rows(page, "cards")).toHaveLength(0);
  });

  test("placement: the arrow keys move through the three options and Not sure yet without committing", async ({
    page,
  }) => {
    await open(page);
    await page.locator('[data-quiz-option="a"]').focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator('[data-quiz-option="b"]')).toBeFocused();
    await expect(page.locator('[data-quiz-option="b"]')).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("[data-not-sure]")).toBeFocused();
    await expect(page.locator(FEEDBACK)).toHaveCount(0);
    expect((await rows(page, "attempts")).length).toBe(0);
    await page.keyboard.press("Enter");
    await expect(page.locator(FEEDBACK)).toBeVisible();
  });

  test("placement: Next question moves to question 2 and focuses its heading", async ({ page }) => {
    await open(page);
    await answer(page, "b", "guess");
    await page.locator(PRIMARY).click();
    await expect(page.locator("[data-placement-position]")).toHaveText(
      "Part 1: The game. Question 2 of 6.",
    );
    await expect(page.locator(QUESTION)).toBeFocused();
    await expect(page.locator(FEEDBACK)).toHaveCount(0);
    await expect(page.locator(PRIMARY)).toHaveCount(0);
  });

  test("placement: the confidence buttons sit side by side from 480 px and stack below", async ({
    page,
  }) => {
    for (const [width, side] of [
      [768, true],
      [375, false],
    ] as const) {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await page.locator('[data-quiz-option="b"]').click();
      const [a, b] = await Promise.all([
        page.locator('[data-confidence="sure"]').boundingBox(),
        page.locator('[data-confidence="guess"]').boundingBox(),
      ]);
      expect(a && b).toBeTruthy();
      if (!a || !b) continue;
      expect(Math.abs(a.y - b.y) < 2, `${width}: same row`).toBe(side);
      expect(Math.round(a.width)).toBe(Math.round(b.width));
    }
  });

  test("placement: axe passes at 375 and 1440 before an answer and after the feedback", async ({
    page,
  }) => {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      await expectNoAxeViolations(page, `placement question at ${width}`);
      await page.locator('[data-quiz-option="b"]').click();
      await expectNoAxeViolations(page, `placement confidence row at ${width}`);
      await page.locator('[data-confidence="sure"]').click();
      await expect(page.locator(FEEDBACK)).toBeVisible();
      await expectNoAxeViolations(page, `placement feedback at ${width}`);
    }
  });
});

const INTRO = "/start/placement";

/** Answer `count` questions with "Not sure yet", which works for a choice and a pitch item, and move on. */
async function answerFirst(page: Page, count: number): Promise<void> {
  for (let n = 0; n < count; n += 1) {
    await page.locator("[data-not-sure]").click();
    await expect(page.locator(FEEDBACK)).toBeVisible();
    await page.locator(PRIMARY).click();
  }
}

test.describe("placement: intro and resume", () => {
  test("placement: the intro lists four parts, says no score, and the one primary starts part 1", async ({
    page,
  }) => {
    await page.goto(`/?tnk-now=${NOW}`);
    await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
    await page.goto(INTRO);
    await expect(
      page.getByRole("heading", { level: 1, name: "Find your starting point" }),
    ).toBeVisible();
    await expect(page.getByText("4 short parts, about 3 minutes each, no score.")).toBeVisible();
    await expect(page.locator("[data-list-row=link]")).toHaveCount(4);
    await expect(page.locator("[data-primary]")).toHaveText("Start part 1: The game");
    await expect(page.getByRole("link", { name: "See your map" })).toHaveCount(0);
    // The guess line has a source chip that opens a registry entry.
    await expect(
      page
        .locator("[data-guess-source], main button, main a")
        .filter({ hasText: /^\[?\d+\]?$/ })
        .first(),
    ).toBeVisible();
    await page.locator("[data-primary]").click();
    await expect(page).toHaveURL(/\/start\/placement\/the-game$/);
  });

  test("placement: leave after question 3, reopen: question 4 and the status line; the intro shows In progress and Resume", async ({
    page,
  }) => {
    await open(page);
    await answerFirst(page, 3);
    await expect(page.locator("[data-placement-position]")).toHaveText(
      "Part 1: The game. Question 4 of 6.",
    );
    await page.getByRole("link", { name: "Stop for now" }).click();
    await expect(page).toHaveURL(/\/start\/placement$/);
    await expect(page.locator("[data-list-row=link]").first()).toContainText("In progress");
    await expect(page.locator("[data-primary]")).toHaveText("Resume part 1: The game");

    await page.goto(PART);
    await expect(page.locator("[data-placement-position]")).toHaveText(
      "Part 1: The game. Question 4 of 6.",
    );
    await expect(page.getByText("Picked up where you left off.")).toBeVisible();
  });

  test("placement: an unknown part id returns to the intro with a plain line", async ({ page }) => {
    await page.goto(`/?tnk-now=${NOW}`);
    await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
    await page.goto("/start/placement/not-a-part");
    await expect(page).toHaveURL(/\/start\/placement$/);
    await expect(page.getByText("This part doesn’t exist. Pick one from the list.")).toBeVisible();
  });

  test("placement: axe passes on the intro at 375 and 1440", async ({ page }) => {
    for (const width of [375, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/?tnk-now=${NOW}`);
      await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
      await page.goto(INTRO);
      await expect(page.locator("[data-primary]")).toBeVisible();
      await expectNoAxeViolations(page, `placement intro at ${width}`);
    }
  });
});

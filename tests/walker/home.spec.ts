// PROG-05, D-50 home (06-15): exactly one primary action chosen from real progress, a warm recap
// after a gap and the quiet days line. Runs on the fixtures build on port 4174 only (never 5173).
// The clock is fixed with `tnk-now` and the time zone with Playwright, so the learner day is the
// same wherever the test runs. Profiles live in tests/walker/profiles/.
import { expect, type Page, test } from "@playwright/test";
import { walkedLessons } from "./manifest.ts";
import { expectNoAxeViolations, settle } from "./passes.ts";

test.use({ timezoneId: "Asia/Riyadh" });

const PITCH_TOOLS = walkedLessons().find((l) => l.id === "fx-pitch-tools");
const TITLES = walkedLessons().map((l) => l.title);
/** Titles of the Track 0 lessons: home words their button "Start here: how this app works" (D-14). */
const TRACK_ZERO_TITLES = walkedLessons()
  .filter((l) => l.dir?.includes("/t00-start-here/") ?? false)
  .map((l) => l.title);

/** The label of the "Start" button for a next lesson, by the track it belongs to. */
function startLabel(title: string): string {
  return TRACK_ZERO_TITLES.includes(title)
    ? `Start here: ${title.charAt(0).toLowerCase()}${title.slice(1)}`
    : `Start: ${title}`;
}
const PREDICT_HEADING = PITCH_TOOLS?.steps.find((s) => s.id === "predict-the-area")?.heading ?? "";
/** The screen number of the predict step and the screen count of the lesson, read from the manifest so a new step moves them. */
const PREDICT_SCREEN = (PITCH_TOOLS?.steps.findIndex((s) => s.id === "predict-the-area") ?? -1) + 1;
const SCREEN_TOTAL = PITCH_TOOLS?.steps.length ?? 0;

/** The last study day of the mid-lesson profile (2026-11-28), so no recap shows. */
const STUDY_DAY_NOW = "2026-11-28T06:00:00.000Z";
/** Two learner days after the mid-lesson profile's last study day. */
const TWO_DAYS_NOW = "2026-11-30T06:00:00.000Z";
/** The learner day 2026-12-10: eight days after the away-8-days profile's last study day. */
const DEC_10 = "2026-12-10T06:00:00.000Z";
/** Before any card of the all-done profile is due. */
const BEFORE_DUE = "2026-11-20T06:00:00.000Z";

/** Words the home page may never hold (D-40): no guilt, no catch-up, no streak framing. */
const BANNED =
  /missed|behind|catch up|overdue|streak|in a row|you haven.t|backlog|days? (ago|away)|\b\d+ days\b/i;

/** Seed the profile and the clock, then wait until the walker hooks have finished. */
async function openHome(page: Page, profile: string, now: string): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${now}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await expect(page.locator("main h1")).toBeVisible();
}

/** Every row of one table of IndexedDB `tnk`. */
function rows<T>(page: Page, table: string): Promise<T[]> {
  return page.evaluate(
    (name) =>
      new Promise<unknown[]>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve([]);
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains(name)) {
            db.close();
            resolve([]);
            return;
          }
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

/** Exactly one primary button, and nothing else with the accent fill. */
async function expectOnePrimary(page: Page): Promise<void> {
  await expect(page.locator("[data-primary]")).toHaveCount(1);
  await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
}

test.describe("home", () => {
  test.beforeAll(() => {
    expect(PITCH_TOOLS?.title, "manifest title of fx-pitch-tools").toBeTruthy();
    expect(PREDICT_HEADING, "manifest heading of predict-the-area").toBeTruthy();
  });

  test("home: resume the unfinished lesson", async ({ page }) => {
    const title = PITCH_TOOLS?.title ?? "";
    await openHome(page, "mid-lesson", STUDY_DAY_NOW);

    await expect(page.locator("main h1")).toHaveText(title);
    await expect(
      page.getByText(
        new RegExp(
          `^Predict, screen ${PREDICT_SCREEN} of ${SCREEN_TOTAL}\\. About \\d+ min left\\.$`,
        ),
      ),
    ).toBeVisible();
    await expect(page.locator("[data-recap]")).toHaveCount(0);
    await expectOnePrimary(page);
    const resume = page.getByRole("button", { name: `Resume: ${title}` });
    await expect(resume).toBeVisible();

    // The one button opens the saved screen.
    await resume.click();
    await expect(page).toHaveURL(/\/learn\/fx-pitch-tools/);
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(PREDICT_HEADING);
  });

  test("home: reviews due", async ({ page }) => {
    await openHome(page, "reviews-due", DEC_10);
    await expect(page.locator("main h1")).toHaveText("Today’s reviews");
    // Four cards: ceil(4 x 20 s / 60) is 2 minutes.
    await expect(page.getByText("4 cards, about 2 min. One card at a time.")).toBeVisible();
    await expectOnePrimary(page);
    await page.getByRole("button", { name: "Start today’s reviews" }).click();
    await expect(page).toHaveURL(/\/review$/);
    await expect(page.locator("[data-review-position]")).toHaveText("Card 1 of 4 today");
  });

  test("home: next lesson", async ({ page }) => {
    await openHome(page, "fresh", DEC_10);
    const heading = (await page.locator("main h1").textContent()) ?? "";
    expect(TITLES, "the h1 is a lesson of this build").toContain(heading);
    await expect(
      page.getByText(/^Next in the study order\. .+, part [A-Z]\. About \d+ min\.$/),
    ).toBeVisible();
    await expectOnePrimary(page);
    await expect(page.getByRole("button", { name: startLabel(heading) })).toBeVisible();
    // Nothing was studied, so there is no days line and no recap.
    await expect(page.locator("[data-days-summary]")).toHaveCount(0);
    await expect(page.locator("[data-recap]")).toHaveCount(0);
  });

  test("home: nothing due", async ({ page }) => {
    await openHome(page, "all-done", BEFORE_DUE);
    await expect(page.locator("main h1")).toHaveText("Nothing due today");
    await expect(
      page.getByText(
        "Every lesson in this build is finished and no card is due. New lessons appear in What’s new.",
      ),
    ).toBeVisible();
    await expectOnePrimary(page);
    await expect(page.getByRole("button", { name: "Browse the tracks" })).toBeVisible();

    // The days line: two figures and the standalone link.
    const summary = page.locator("[data-days-summary]");
    await expect(summary).toContainText("Days learned this month: 2. In total: 16.");
    await summary.getByRole("link", { name: "Your progress" }).click();
    await expect(page).toHaveURL(/\/progress$/);
    await expect(page.getByRole("heading", { level: 1, name: "Your progress" })).toBeVisible();
  });

  test("home: welcome back after a week", async ({ page }) => {
    const title = PITCH_TOOLS?.title ?? "";
    await openHome(page, "away-8-days", DEC_10);

    await expect(page.locator("main h1")).toHaveText("Welcome back");
    await expect(page.locator("[data-recap-cue]")).toHaveText(
      `Last time: “${title}”, Predict screen ${PREDICT_SCREEN}: “${PREDICT_HEADING}”.`,
    );
    await expectOnePrimary(page);
    const resume = page.getByRole("button", { name: `Resume: ${title}` });
    await expect(resume).toBeVisible();

    // No number of days away and no guilt or catch-up wording anywhere on the page.
    const text = (await page.locator("main").textContent()) ?? "";
    expect(text).not.toMatch(BANNED);
    // Phase 12 put the club building and the finished count on home ([data-figure]): curriculum
    // counts such as "1 180 micro-lessons" are drawing labels, not days. So the "8" check reads the
    // words outside the figures, and the figures are held to the banned words above plus "day".
    const words = await page.locator("main").evaluate((main) => {
      const copy = main.cloneNode(true) as HTMLElement;
      for (const f of copy.querySelectorAll("[data-figure]")) f.remove();
      return copy.textContent ?? "";
    });
    expect(words).not.toContain("8");
    for (const figureText of await page.locator("main [data-figure]").allTextContents()) {
      expect(figureText).not.toMatch(/(^|[^a-z])days?([^a-z]|$)/i);
    }

    // D-39: seven cards were due and the day's cap is five, so two moved to later days before the
    // queue was built; nothing on the page says so.
    await expect
      .poll(async () => {
        const cards = await rows<{ dueDay: string }>(page, "cards");
        return cards.filter((c) => c.dueDay <= "2026-12-10").length;
      })
      .toBe(5);
    expect(await rows(page, "cards")).toHaveLength(7);

    await resume.click();
    await expect(page).toHaveURL(/\/learn\/fx-pitch-tools/);
    await expect(page.locator("[data-lesson-step] h2").first()).toHaveText(PREDICT_HEADING);
  });

  test("home: picking up after two days", async ({ page }) => {
    const title = PITCH_TOOLS?.title ?? "";
    await openHome(page, "mid-lesson", TWO_DAYS_NOW);
    await expect(page.locator("main h1")).toHaveText("Picking up from last time");
    await expect(page.locator("[data-recap-cue]")).toContainText(
      `Last time: “${title}”, Predict screen ${PREDICT_SCREEN}`,
    );
    await expectOnePrimary(page);
    expect((await page.locator("main").textContent()) ?? "").not.toMatch(BANNED);

    // One lesson screen counts the day, so the next visit is the plain case again.
    await page.goto("/learn/fx-pitch-tools?step=see-the-pitch");
    await expect(page.locator("[data-lesson-step] h2").first()).toBeVisible();
    await page.locator('[data-step-nav] [data-variant="primary"]').click();
    await expect.poll(async () => (await rows(page, "studyDays")).length).toBe(2);
    await page.goto("/");
    await expect(page.locator("main h1")).toHaveText(title);
    await expect(page.locator("[data-recap]")).toHaveCount(0);
    await expectOnePrimary(page);
  });

  test("home: private window", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "indexedDB", { value: undefined, configurable: true });
    });
    await page.goto("/");
    await expect(page.locator("main h1")).toBeVisible();
    await expect(page.locator("[data-storage-status]")).toHaveText(
      "Progress can’t be saved in this window, so it lasts until you close it. Open the app in a normal window to keep it.",
    );
    await expect(page.locator('[data-tone="danger"]')).toHaveCount(0);
    await expectOnePrimary(page);

    // Lessons still run on the memory store.
    await page.locator("[data-primary]").click();
    await expect(page).toHaveURL(/\/learn\//);
    await expect(page.locator("[data-lesson-step] h2").first()).toBeVisible();
  });

  test("home: one primary", async ({ page }) => {
    // The third value says whether home shows the quiet Short session button. A short session
    // could offer the shipped app tour (effort low, 5 min) to every profile here (07-20, D-36), but
    // home offers it only once a lesson is finished (07-UI-REVIEW fix 3): `fresh`, `mid-lesson` and
    // `away-8-days` have no finished lesson, so the button is absent there.
    const cases: [string, string, boolean][] = [
      ["fresh", DEC_10, false],
      ["mid-lesson", STUDY_DAY_NOW, false],
      ["mid-lesson", TWO_DAYS_NOW, false],
      ["reviews-due", DEC_10, true],
      ["away-8-days", DEC_10, false],
      ["all-done", BEFORE_DUE, true],
      // 08-31: no card is due and a Watch Gym clip is the session (D-36), so the button shows.
      ["low-energy-clip", DEC_10, true],
    ];
    for (const [profile, now, session] of cases) {
      await openHome(page, profile, now);
      await expectOnePrimary(page);
      // Standalone links carry no accent fill; the only other button is the quiet Short session
      // button (06-16), which has no accent fill either.
      await expect(page.locator("main button:not([data-session-button])")).toHaveCount(1);
      if (session) {
        await expect(page.locator("[data-session-button]")).toHaveAttribute(
          "data-variant",
          "quiet",
        );
      } else {
        await expect(page.locator("[data-session-button]")).toHaveCount(0);
      }
    }
  });

  test("home: axe, layout and long text", async ({ page }) => {
    // The recap case and the plain case, at three widths each.
    for (const [profile, now, recap] of [
      ["away-8-days", DEC_10, true],
      ["mid-lesson", STUDY_DAY_NOW, false],
    ] as const) {
      await openHome(page, profile, now);
      await expect(page.locator("[data-recap]")).toHaveCount(recap ? 1 : 0);
      for (const width of [375, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await expectNoAxeViolations(page, `/ ${recap ? "recap" : "plain"} at ${width}`);
      }
      // Nothing scrolls sideways at 320.
      await page.setViewportSize({ width: 320, height: 800 });
      await settle(page);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        `no horizontal overflow at 320 (${profile})`,
      ).toBe(true);
    }
  });
});

// The chapter wrap-up page and its row on the part page (08-22, D-21..D-23, UI-SPEC E2 and E3). Runs on
// the fixtures build on port 4174 only (never 5173). The fixtures build merges
// content/_fixtures/chapters/t01-the-game.json into the chapters module: "Fixture wrap-up chapter"
// lists the fixture lessons fx-pitch-tools and fx-pitch-answers and ends on the fixture mission
// fx-wg-tap. Profiles are seeded with `tnk-profile` and the clock with `tnk-now`; the generator is
// src/progress/profiles/chapter1-done.test.ts. Titles start "wrap:" so `npm run e2e -- -g "wrap:"`
// runs them.
import { expect, type Page, test } from "@playwright/test";
import { keyboardDriver } from "./drivers.ts";
import { expectNoAxeViolations, KEYBOARD_VIEWPORTS } from "./passes.ts";
import { installPerfObservers } from "./perf.ts";

const NOW = "2026-12-10T06:00:00.000Z";
const PART = "/tracks/t01-the-game/part-a";
const WRAP = `${PART}/chapters/fx-wrap-chapter/wrap`;
const TITLE = "Wrap-up: Fixture wrap-up chapter";
const PRIMARY = "[data-primary]";
const SAVED = "Saved on this computer.";
const TWO_SENTENCES = "Sané shoots from the six-yard box. The goal-area line shows it.";
const THEMES = ["light", "dark"] as const;
const LINE = "A clip, two sentences and a scout question. About 5 min.";
const BEST_AFTER = "Best after the chapter’s lessons.";

test.use({ timezoneId: "Asia/Riyadh" });

/** Seed a profile and the clock (or only the clock), then wait until the walker hooks have finished. */
async function seed(page: Page, profile?: string): Promise<void> {
  await page.goto(`/?${profile ? `tnk-profile=${profile}&` : ""}tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
}

/** Open the wrap-up page and wait for its heading. */
async function open(page: Page, profile?: string): Promise<void> {
  await seed(page, profile);
  await page.goto(WRAP);
  await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
}

const explainField = (page: Page) => page.locator('[data-wrap-field="explain"]');
const scoutField = (page: Page) => page.locator('[data-wrap-field="scout"]');

/** The chapter number the page shows ("Chapter {n} of 6"). */
async function chapterNumber(page: Page): Promise<number> {
  const line = await page.getByText(/^Chapter \d+ of \d+\. About 5 min\./).textContent();
  return Number(/^Chapter (\d+) of/.exec(line ?? "")?.[1]);
}

/** Every row of an IndexedDB store of the app database, or [] while it is absent. */
function rowsOf(page: Page, store: string): Promise<Record<string, unknown>[]> {
  return page.evaluate(
    (name) =>
      new Promise<Record<string, unknown>[]>((resolve) => {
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
            resolve(all.result as Record<string, unknown>[]);
          };
          all.onerror = () => {
            db.close();
            resolve([]);
          };
        };
      }),
    store,
  );
}

/** Make every write to the local store throw once `window.__failWrites` is raised. */
async function refuseWritesWhenAsked(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as { __failWrites?: boolean };
    for (const name of ["put", "add"] as const) {
      const original = IDBObjectStore.prototype[name];
      IDBObjectStore.prototype[name] = function (...args: Parameters<typeof original>) {
        if (w.__failWrites) throw new DOMException("walker: write refused", "QuotaExceededError");
        return original.apply(this, args);
      };
    }
  });
}

test.describe("wrap: the chapter wrap-up page", () => {
  test("wrap: type two sentences, finish, see the status line, reload to the finished state", async ({
    page,
  }) => {
    await open(page);
    const n = await chapterNumber(page);
    expect(n).toBeGreaterThan(0);
    await expect(page.locator("h1")).toHaveCount(1);
    await explainField(page).fill(TWO_SENTENCES);
    // The learner leaves the field, so the note is saved before the page is finished.
    await scoutField(page).focus();
    await expect(page.getByText(SAVED)).toBeVisible();
    await expect(page.locator(PRIMARY)).toHaveCount(1);
    await page.getByRole("button", { name: "Finish the wrap-up" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: `Chapter ${n} wrapped up.` }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toHaveCount(0);

    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
    await expect(page.locator("[data-wrap-done]")).toContainText("Finished");
    await expect(explainField(page)).toHaveValue(TWO_SENTENCES);
    await expect(page.locator("[data-wrap-model]")).toBeVisible();
    await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toHaveCount(0);
    await expect(page.locator(PRIMARY)).toHaveCount(0);
  });

  test("wrap: a fresh page shows three parts with empty fields, one primary and an enabled finish", async ({
    page,
  }) => {
    await open(page);
    await expect(page.getByText("Nothing here is scored.")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toContainText([
      "1. Watch one clip",
      "2. Explain it in two sentences",
      "3. What would a scout look for here?",
    ]);
    await expect(explainField(page)).toHaveValue("");
    await expect(scoutField(page)).toHaveValue("");
    await expect(page.getByRole("textbox", { name: "Your two sentences" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your answer", exact: true })).toBeVisible();
    await expect(page.locator(PRIMARY)).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toBeEnabled();
    // The embedded clip has no "Next clip", and the page keeps the one primary.
    await expect(page.getByRole("button", { name: "Next clip" })).toHaveCount(0);
    await expect(page.getByText("A model answer", { exact: true })).toHaveCount(0);
  });

  test("wrap: the clip plays inside the page: Check answer is quiet and the reveal offers only Watch it again", async ({
    page,
  }) => {
    await open(page);
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await page.getByRole("button", { name: "Play sequence" }).click();
    const panel = page.locator("[data-pitch-panel]");
    await expect(panel).toHaveAttribute("data-panel-open", "true");
    await panel.scrollIntoViewIfNeeded();
    const at = await page.evaluate(
      ({ x, y }) => {
        const g = document.querySelector<SVGGElement>("[data-pitch-panel] [data-canonical-root]");
        const m = g?.getScreenCTM();
        if (!g || !m) return null;
        const q = new DOMPoint(x, y).matrixTransform(m);
        return { x: q.x, y: q.y };
      },
      { x: 99.5, y: 24.84 },
    );
    if (!at) throw new Error("the panel pitch has no canonical root");
    await page.mouse.click(at.x, at.y);
    const check = page.getByRole("button", { name: "Check answer" });
    await expect(check).toBeVisible();
    // Quiet: the page keeps its one accent fill for "Finish the wrap-up".
    await expect(page.locator(PRIMARY)).toHaveCount(1);
    await expect(page.locator('[data-primary]:has-text("Check answer")')).toHaveCount(0);
    await check.click();
    await expect(page.locator("[data-reveal]")).toBeVisible();
    await expect(page.getByRole("button", { name: "Watch it again" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next clip" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "That’s enough" })).toHaveCount(0);
    await expect(page.locator(PRIMARY)).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toBeEnabled();
  });

  test("wrap: 'Show a model answer' waits for text; 'Show it without writing' opens it at once", async ({
    page,
  }) => {
    await open(page);
    const show = page.getByRole("button", { name: "Show a model answer" });
    await expect(show).toBeDisabled();
    await scoutField(page).fill("Lines and thirds.");
    await expect(show).toBeEnabled();
    await show.click();
    const model = page.locator("[data-wrap-model]");
    await expect(model.getByRole("heading", { level: 3, name: "A model answer" })).toBeFocused();
    await expect(model.locator("li")).toHaveCount(3);
    // Each point has a source chip, and the note says how to compare.
    await expect(model.locator("[data-claim-meta]")).toHaveCount(3);
    await expect(
      model.getByText("Yours may say it differently. Compare the ideas, not the words."),
    ).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
    await expect(page.getByText("A model answer", { exact: true })).toHaveCount(0);
    await page.getByRole("link", { name: "Show it without writing" }).click();
    await expect(page.locator("[data-wrap-model] li")).toHaveCount(3);
  });

  test("wrap: the two fields stop at 400 and 300 characters", async ({ page }) => {
    await open(page);
    await explainField(page).fill("a".repeat(399));
    await explainField(page).focus();
    await page.keyboard.press("End");
    await page.keyboard.type("bc");
    await expect(explainField(page)).toHaveValue(`${"a".repeat(399)}b`);
    await scoutField(page).fill("d".repeat(299));
    await scoutField(page).focus();
    await page.keyboard.press("End");
    await page.keyboard.type("ef");
    await expect(scoutField(page)).toHaveValue(`${"d".repeat(299)}e`);
    // The last 40 characters say how many are left, politely.
    await expect(page.getByText("0 characters left").first()).toBeVisible();
  });

  test("wrap: notes save on this computer, toast once per visit, and wrap:<chapter> is the lesson id", async ({
    page,
  }) => {
    await open(page);
    await explainField(page).fill("First sentence. Second sentence.");
    await scoutField(page).focus();
    await expect(page.getByText(SAVED)).toHaveCount(1);
    await scoutField(page).fill("The penalty area.");
    // 600 ms of quiet saves too, and the toast does not come a second time.
    await expect.poll(async () => (await rowsOf(page, "notes")).length, { timeout: 5000 }).toBe(2);
    await page.waitForTimeout(300);
    await expect(page.getByText(SAVED)).toHaveCount(1);
    const notes = await rowsOf(page, "notes");
    expect(notes.map((n) => [n.lessonId, n.stepId, n.text]).sort()).toEqual([
      ["wrap:fx-wrap-chapter", "explain", "First sentence. Second sentence."],
      ["wrap:fx-wrap-chapter", "scout", "The penalty area."],
    ]);
    // A change edits the same row; it never adds a second one.
    await explainField(page).fill("Changed.");
    await scoutField(page).focus();
    await expect
      .poll(async () => (await rowsOf(page, "notes")).find((n) => n.stepId === "explain")?.text)
      .toBe("Changed.");
    expect(await rowsOf(page, "notes")).toHaveLength(2);
  });

  test("wrap: 'Say it out loud instead' marks the part done and records nothing", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("button", { name: "Say it out loud instead" }).click();
    await expect(
      page.getByText("Nothing is recorded. Say it in about 30 seconds, then carry on."),
    ).toBeVisible();
    await expect(page.locator('[data-wrap-part="explain"] [data-badge="done"]')).toBeVisible();
    await expect(page.getByText(/timer|countdown|seconds left/i)).toHaveCount(0);
    expect(await rowsOf(page, "notes")).toHaveLength(0);
  });

  test("wrap: a refused save keeps the text and says so in a danger line; a refused finish says so too", async ({
    page,
  }) => {
    await refuseWritesWhenAsked(page);
    await open(page);
    await page.evaluate(() => {
      (window as unknown as { __failWrites?: boolean }).__failWrites = true;
    });
    await explainField(page).fill("Kept on screen.");
    await scoutField(page).focus();
    const error = page.locator('[data-error="notes"]');
    await expect(error).toHaveText(
      "Your sentences couldn’t be saved. Copy them somewhere safe, then reload the page.",
    );
    await expect(error).toHaveAttribute("role", "alert");
    await expect(explainField(page)).toHaveValue("Kept on screen.");
    await expect(page.getByText(SAVED)).toHaveCount(0);
    await expectNoAxeViolations(page, "wrap-up after a refused save");

    await page.getByRole("button", { name: "Finish the wrap-up" }).click();
    await expect(page.locator('[data-error="finish"]')).toHaveText(
      "This wrap-up couldn’t be marked as finished. Reload the page and try again.",
    );
    await expect(page.getByText(/wrapped up\./)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toBeVisible();
  });

  test("wrap: finishing records the chapter, counts a unit and writes no card, no review log and no streak", async ({
    page,
  }) => {
    await open(page, "fresh");
    const n = await chapterNumber(page);
    await page.getByRole("button", { name: "Finish the wrap-up" }).click();
    await expect(page.getByText(`Chapter ${n} wrapped up.`)).toBeVisible();
    // The last chapter has no next one to open, so the way on is back to the track.
    const next = page.getByRole("link", { name: "Back to Track 1" });
    await expect(next).toHaveAttribute("href", "/tracks/t01-the-game");
    // Finished at once, with the first instant kept.
    const settings = await rowsOf(page, "settings");
    const ends = settings.find((row) => row.key === "chapterEnds");
    expect(ends?.value).toMatchObject({ version: 1, done: { "fx-wrap-chapter": NOW } });
    const last = settings.find((row) => row.key === "lastUnit");
    expect(last?.value).toMatchObject({ kind: "chapter-end" });
    expect((await rowsOf(page, "studyDays")).length).toBe(1);
    expect(await rowsOf(page, "cards")).toHaveLength(0);
    expect(await rowsOf(page, "reviewLogs")).toHaveLength(0);
    await page.reload();
    await expect(page.locator("[data-wrap-done]")).toBeVisible();
    const again = (await rowsOf(page, "settings")).find((row) => row.key === "chapterEnds");
    expect(again?.value).toMatchObject({ done: { "fx-wrap-chapter": NOW } });
  });

  test("wrap: an unknown chapter, a chapter of another part and an unknown track show the not-found line", async ({
    page,
  }) => {
    for (const path of [
      `${PART}/chapters/no-such-chapter/wrap`,
      "/tracks/t01-the-game/part-b/chapters/fx-wrap-chapter/wrap",
      "/tracks/t09-nope/part-a/chapters/fx-wrap-chapter/wrap",
    ]) {
      await page.goto(path);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(
        page.getByText("This chapter doesn’t exist. Pick one from Track 1."),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toHaveCount(0);
    }
  });

  test("wrap: keyboard only, from the first field to the finished state", async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 1024 });
    await open(page);
    const n = await chapterNumber(page);
    const keys = keyboardDriver(page);
    await keys.tabTo(page.getByRole("textbox", { name: "Your two sentences" }));
    await keys.type("He shoots from the goal area.");
    await keys.tabTo(scoutField(page));
    await keys.type("The penalty area line.");
    await keys.tabTo(page.getByRole("button", { name: "Show a model answer" }));
    await keys.press("Enter");
    await expect(page.locator("[data-wrap-model] li")).toHaveCount(3);
    await keys.tabTo(page.getByRole("button", { name: "Finish the wrap-up" }));
    await keys.press("Enter");
    await expect(page.getByText(`Chapter ${n} wrapped up.`)).toBeVisible();
  });

  test("wrap: the h1 is there at once and the saved note fills in without layout shift above 0.1", async ({
    page,
  }) => {
    await open(page);
    await explainField(page).fill(TWO_SENTENCES);
    await scoutField(page).fill("Lines and thirds.");
    await page.getByRole("button", { name: "Show a model answer" }).click();
    await page.getByRole("button", { name: "Finish the wrap-up" }).click();
    await expect(page.locator('[data-wrap-status]:has-text("wrapped up")')).toBeVisible();
    const fresh = await page.context().newPage();
    await installPerfObservers(fresh);
    await fresh.goto(WRAP);
    await expect(fresh.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
    // The loader read the notes first, so the sentences are in the field with the heading.
    await expect(fresh.locator('[data-wrap-field="explain"]')).toHaveValue(TWO_SENTENCES);
    await fresh.waitForLoadState("networkidle");
    await fresh.waitForTimeout(500);
    const cls = await fresh.evaluate(
      () => (window as unknown as { __perf: { cls: number } }).__perf.cls,
    );
    expect(cls, "CLS of the wrap-up page").toBeLessThan(0.1);
    await fresh.close();
  });
});

test.describe("wrap: the wrap-up row on the part page", () => {
  const section = (page: Page) => page.locator('section[data-chapter="fx-wrap-chapter"]');

  test("wrap: a chapter ends with its row; line 2 adds 'Best after…' while a lesson is unfinished", async ({
    page,
  }) => {
    await seed(page);
    await page.goto(PART);
    await expect(section(page).getByRole("heading", { level: 2 })).toContainText(
      "Fixture wrap-up chapter",
    );
    const row = section(page).locator("[data-wrap-row] a");
    await expect(row).toHaveAttribute("href", WRAP);
    await expect(row).toContainText("Wrap-up: Fixture wrap-up chapter");
    await expect(row).toContainText(`${LINE} ${BEST_AFTER}`);
    await expect(row.locator('[data-badge="done"]')).toHaveCount(0);
    // The row is last in the section, after the lessons, and never locked: it opens the page.
    const lastRow = await section(page).evaluate((el) => {
      const rows = [...el.querySelectorAll("[data-list-row]")];
      return rows[rows.length - 1]?.closest("[data-wrap-row]") !== null;
    });
    expect(lastRow).toBe(true);
    await row.click();
    await expect(page).toHaveURL(new RegExp(`${WRAP}$`));
    await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
  });

  test("wrap: with the chapter's lessons finished the hint goes, and a finished wrap-up shows the done badge", async ({
    page,
  }) => {
    await seed(page, "chapter1-done");
    await page.goto(PART);
    const row = section(page).locator("[data-wrap-row] a");
    await expect(row).toContainText(LINE);
    await expect(row).not.toContainText(BEST_AFTER);
    await expect(row.locator('[data-badge="done"]')).toHaveCount(0);
    await row.click();
    await expect(page.getByRole("heading", { level: 1, name: TITLE })).toBeVisible();
    await page.getByRole("button", { name: "Finish the wrap-up" }).click();
    await expect(page.getByText(/wrapped up\./)).toBeVisible();
    await page.goto(PART);
    await expect(section(page).locator('[data-wrap-row] [data-badge="done"]')).toContainText(
      "Finished",
    );
  });

  test("wrap: the chapter1-done profile opens a fresh wrap-up with no sentences", async ({
    page,
  }) => {
    await open(page, "chapter1-done");
    await expect(explainField(page)).toHaveValue("");
    await expect(page.locator("[data-wrap-done]")).toHaveCount(0);
    await expect(page.locator(PRIMARY)).toHaveCount(1);
  });
});

for (const theme of THEMES) {
  test.describe(`wrap: axe, ${theme} theme`, () => {
    test.use({ colorScheme: theme });
    for (const viewport of KEYBOARD_VIEWPORTS) {
      test(`wrap: axe on the wrap-up page, fresh, with the model answer and finished, at ${viewport.width} px, ${theme} theme`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await open(page);
        await expectNoAxeViolations(page, `wrap-up fresh at ${viewport.width} (${theme})`);
        await page.getByRole("link", { name: "Show it without writing" }).click();
        await expect(page.locator("[data-wrap-model]")).toBeVisible();
        await expectNoAxeViolations(page, `wrap-up with model at ${viewport.width} (${theme})`);
        await page.getByRole("button", { name: "Finish the wrap-up" }).click();
        await expect(page.getByText(/wrapped up\./)).toBeVisible();
        await expectNoAxeViolations(page, `wrap-up finished at ${viewport.width} (${theme})`);
      });

      test(`wrap: axe on the part page with the wrap-up row at ${viewport.width} px, ${theme} theme`, async ({
        page,
      }) => {
        await page.setViewportSize(viewport);
        await seed(page);
        await page.goto(PART);
        await expect(page.locator("[data-wrap-row]").first()).toBeVisible();
        await expectNoAxeViolations(
          page,
          `part page with wrap row at ${viewport.width} (${theme})`,
        );
      });
    }
  });
}

// The real Chapter 1 wrap-up ships with 08-26: its row sits on the part page and its address opens
// the page with the shot-spot clip (mission wg1-city-liverpool-shot-spot, ending the-pitch).
const REAL_WRAP = `${PART}/chapters/the-pitch/wrap`;

test.describe("wrap: the shipped Chapter 1 wrap-up", () => {
  test("wrap: the part page row opens Chapter 1's wrap-up", async ({ page }) => {
    await seed(page);
    await page.goto(PART);
    const row = page.locator('section[data-chapter="the-pitch"] [data-wrap-row]');
    await expect(row).toHaveCount(1);
    await expect(row).toContainText("Wrap-up: The pitch");
    await row.getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`${REAL_WRAP}$`));
    await expect(page.getByRole("heading", { level: 1, name: "Wrap-up: The pitch" })).toBeVisible();
  });

  test("wrap: the address of the real wrap-up opens it with the shot-spot clip and its question", async ({
    page,
  }) => {
    await seed(page);
    await page.goto(REAL_WRAP);
    await expect(page.getByRole("heading", { level: 1, name: "Wrap-up: The pitch" })).toBeVisible();
    await expect(page.locator('[data-wrap-chapter="the-pitch"]')).toBeVisible();
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await expect(
      page.getByText("Where on the pitch is Sané when he takes the shot?"),
    ).toBeVisible();
    await expect(page.locator('[data-wrap-part="clip"]')).toBeVisible();
    await expect(page.locator('[data-wrap-part="explain"]')).toBeVisible();
    await expect(page.locator('[data-wrap-part="scout"]')).toBeVisible();
    await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toBeEnabled();
    await expectNoAxeViolations(page, "the real Chapter 1 wrap-up, fresh");
    // The model answer cites the Laws: every chip sits in a paragraph with its sentence, so it is a
    // target inside running text (WCAG 2.5.8; found by the screen review in 08-26).
    await page.getByRole("link", { name: "Show it without writing" }).click();
    await expect(page.locator("[data-wrap-model] li")).toHaveCount(3);
    const chips = await page.locator("[data-wrap-model] [data-source-chip]").count();
    expect(chips).toBeGreaterThan(0);
    await expect(page.locator("[data-wrap-model] li > p [data-source-chip]")).toHaveCount(chips);
    await expectNoAxeViolations(page, "the real Chapter 1 wrap-up with its model answer");
  });
});

// The real Chapter 2 wrap-up ships with 08-28: its row sits on the part page, its address opens the page
// with the scorer clip (mission wg1-city-liverpool-scorer, ending the-match-and-its-officials), and
// finishing Chapter 1's wrap-up offers "Next: Chapter 2: The match and its officials".
const CHAPTER2 = "the-match-and-its-officials";
const REAL_WRAP_2 = `${PART}/chapters/${CHAPTER2}/wrap`;
const TITLE_2 = "Wrap-up: The match and its officials";

test.describe("wrap: the shipped Chapter 2 wrap-up", () => {
  test("wrap: the part page lists Chapter 2 with its row, which opens Chapter 2's wrap-up", async ({
    page,
  }) => {
    await seed(page);
    await page.goto(PART);
    const section = page.locator(`section[data-chapter="${CHAPTER2}"]`);
    await expect(section).toHaveCount(1);
    await expect(section).toContainText("The match and its officials");
    const row = section.locator("[data-wrap-row]");
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(TITLE_2);
    await row.getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`${REAL_WRAP_2}$`));
    await expect(page.getByRole("heading", { level: 1, name: TITLE_2 })).toBeVisible();
  });

  test("wrap: the address of the Chapter 2 wrap-up opens it with the scorer clip and its model answer", async ({
    page,
  }) => {
    await seed(page);
    await page.goto(REAL_WRAP_2);
    await expect(page.getByRole("heading", { level: 1, name: TITLE_2 })).toBeVisible();
    await expect(page.locator(`[data-wrap-chapter="${CHAPTER2}"]`)).toBeVisible();
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await expect(page.getByText("Who takes the shot at the end of this move?")).toBeVisible();
    await expect(page.locator('[data-wrap-part="clip"]')).toBeVisible();
    await expect(page.locator('[data-wrap-part="explain"]')).toBeVisible();
    await expect(page.locator('[data-wrap-part="scout"]')).toBeVisible();
    await expect(page.getByRole("button", { name: "Finish the wrap-up" })).toBeEnabled();
    await expectNoAxeViolations(page, "the real Chapter 2 wrap-up, fresh");
    await page.getByRole("link", { name: "Show it without writing" }).click();
    await expect(page.locator("[data-wrap-model] li")).toHaveCount(3);
    const chips = await page.locator("[data-wrap-model] [data-source-chip]").count();
    expect(chips).toBeGreaterThan(0);
    await expect(page.locator("[data-wrap-model] li > p [data-source-chip]")).toHaveCount(chips);
    await expectNoAxeViolations(page, "the real Chapter 2 wrap-up with its model answer");
  });

  test("wrap: finishing Chapter 1's wrap-up offers 'Next: Chapter 2: The match and its officials'", async ({
    page,
  }) => {
    await seed(page);
    await page.goto(REAL_WRAP);
    await expect(page.getByRole("heading", { level: 1, name: "Wrap-up: The pitch" })).toBeVisible();
    await page.getByRole("link", { name: "Show it without writing" }).click();
    await page.getByRole("button", { name: "Finish the wrap-up" }).click();
    const next = page.getByRole("link", {
      name: "Next: Chapter 2: The match and its officials",
    });
    await expect(next).toBeVisible();
    await expect(next).toHaveAttribute("href", "/learn/players-and-substitutions");
  });
});

// Review fixes WR-01 and WR-03 on the shipped chapters.
test.describe("wrap: review fixes", () => {
  test("wrap: a history jump from one wrap-up to another shows the other chapter's own notes and saves nothing across", async ({
    page,
  }) => {
    await seed(page);
    await page.goto(REAL_WRAP);
    await expect(page.getByRole("heading", { level: 1, name: "Wrap-up: The pitch" })).toBeVisible();
    await explainField(page).fill("Words about the pitch only.");
    // A client-side step to the other wrap-up, as the back and forward buttons do: the page component is
    // reused by the router, so it must start again from the new chapter's own saved notes.
    await page.evaluate((to) => {
      window.history.pushState({}, "", to);
      window.dispatchEvent(new PopStateEvent("popstate"));
    }, REAL_WRAP_2);
    await expect(
      page.getByRole("heading", { level: 1, name: "Wrap-up: The match and its officials" }),
    ).toBeVisible();
    await expect(page.locator(`[data-wrap-chapter="${CHAPTER2}"]`)).toBeVisible();
    await expect(explainField(page)).toHaveValue("");
    await expect(scoutField(page)).toHaveValue("");
    // Past the 600 ms autosave quiet time, no row of the second chapter holds the first chapter's words.
    await page.waitForTimeout(1200);
    const notes = await rowsOf(page, "notes");
    expect(JSON.stringify(notes)).not.toContain(`wrap:${CHAPTER2}`);
  });

  test("wrap: a double click on Finish counts one unit", async ({ page }) => {
    await seed(page);
    await page.goto(REAL_WRAP);
    await expect(page.getByRole("heading", { level: 1, name: "Wrap-up: The pitch" })).toBeVisible();
    await page.getByRole("button", { name: "Finish the wrap-up" }).dblclick();
    await expect(page.getByText("Chapter 1 wrapped up.")).toBeVisible();
    const days = await rowsOf(page, "studyDays");
    expect(days).toHaveLength(1);
    expect(days[0]?.units).toBe(1);
  });
});

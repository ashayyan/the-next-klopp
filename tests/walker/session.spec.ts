// PROG-04 short session (06-16, D-35 to D-37): one tap from home opens `/session`; it ends when its
// items are done or when "That’s enough" is pressed, with the same words, and the day counts in
// full with `studyDays.lowEnergy` set. Runs on the fixtures build on port 4174 only (never 5173).
// The clock is fixed with `tnk-now` and the time zone with Playwright, so the learner day is
// 2026-12-10 wherever the test runs.
//
// 08-31 (WG-03, D-36): with no card due the picker offers one Watch Gym clip before the low-effort
// lesson, and the fixtures build always has missions. The Phase 6 cases that need the lesson or
// nothing to offer therefore open home with `tnk-clips=none` (walker hook: the short session sees no
// mission); every assertion of those cases is unchanged. The clip session has its own cases below.
import { expect, type Page, test } from "@playwright/test";
import { ORACLES } from "../oracles/index.ts";
import { pointerDriver } from "./drivers.ts";
import { walkedLessons } from "./manifest.ts";
import { expectNoAxeViolations, KEYBOARD_VIEWPORTS, quizKeys, settle } from "./passes.ts";

const NOW = "2026-12-10T06:00:00.000Z";
const SESSION_BUTTON = "Short session, about 4 min";
const POSITION = "[data-session-position]";
const END = "[data-session-end]";
const CARD = "[data-review-card]";
const ENOUGH = "That’s enough";
const LOW_LESSON = walkedLessons().find((l) => l.id === "fx-pitch-answers");

test.use({ timezoneId: "Asia/Riyadh" });

/**
 * Seed the profile and the clock, then wait until the walker hooks have finished. `clips: "none"`
 * hides every Watch Gym mission from the short session for the rest of the tab (08-31); the default
 * restores them, so a case never inherits the setting of an earlier one.
 */
async function openHome(page: Page, profile: string, clips: "all" | "none" = "all"): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${NOW}&tnk-clips=${clips}`);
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

/** The counted day, once the end view has stored it. */
async function expectDayCounted(page: Page): Promise<void> {
  await expect
    .poll(async () => (await rows<{ day: string }>(page, "studyDays")).length)
    .toBeGreaterThan(0);
  const days = await rows<{ day: string; units: number; lowEnergy: boolean }>(page, "studyDays");
  const today = days.find((d) => d.day === "2026-12-10");
  expect(today?.units).toBeGreaterThanOrEqual(1);
  expect(today?.lowEnergy).toBe(true);
}

/** The quiz-choice key of the card on screen, read from the manifest. */
async function keyOfCard(
  page: Page,
): Promise<{ itemId: string; quiz: ReturnType<typeof quizKeys> }> {
  const id = await page.locator(CARD).getAttribute("data-review-card");
  const [lessonId, itemId] = (id ?? "").split("/");
  const lesson = walkedLessons().find((l) => l.id === lessonId);
  if (!lesson || !itemId) throw new Error(`card ${id} is not in the manifest`);
  return { itemId, quiz: quizKeys(lesson) };
}

/** Answer the card on screen with the manifest key, as a learner with the pointer would. */
async function answerRight(page: Page): Promise<void> {
  const { itemId, quiz } = await keyOfCard(page);
  await ORACLES["quiz-choice"]?.complete(pointerDriver(page), { itemId }, { quiz });
  await expect(page.locator(`${CARD} [data-quiz-result="correct"]`)).toBeVisible();
}

/**
 * No timer and no countdown (D-37): outside the card itself, `<main>` holds no clock face, no
 * seconds and no minutes, except the one allowed phrase (`allowed`, "about {n} min" on the intro).
 */
async function expectNoTime(page: Page, allowed?: RegExp): Promise<void> {
  const text = await page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return "";
    const copy = main.cloneNode(true) as HTMLElement;
    for (const part of copy.querySelectorAll("[data-review-card], [data-session-announce]")) {
      part.remove();
    }
    return copy.textContent ?? "";
  });
  const rest = allowed ? text.replace(allowed, "") : text;
  expect(rest).not.toMatch(
    /\d+:\d{2}|\b\d+\s*(s|sec|secs|seconds?|mins?|minutes?)\b|left|remaining/i,
  );
  await expect(page.locator("[role=timer], progress, [role=progressbar]")).toHaveCount(0);
}

test.describe("short session", () => {
  test("short session: one tap from home", async ({ page }) => {
    await openHome(page, "reviews-due");
    const button = page.getByRole("button", { name: SESSION_BUTTON, exact: true });
    await expect(button).toBeVisible();
    // The primary stays the only accent fill; the session button is quiet.
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    await expect(button).toHaveAttribute("data-variant", "quiet");

    await button.click();
    await expect(page).toHaveURL(/\/session$/);
    await expect(page.getByRole("heading", { level: 1, name: "Short session" })).toBeFocused();
    // The reviews-due profile holds four due cards, under the cap of six.
    await expect(page.locator(POSITION)).toHaveText("Card 1 of 4");
    await expect(page.getByRole("link", { name: "That’s enough", exact: true })).toBeVisible();

    await page.getByRole("link", { name: "That’s enough", exact: true }).click();
    await expect(page).toHaveURL(/\/session\?end=1$/);
    await expect(page.getByRole("heading", { level: 1, name: "Short session done" })).toBeFocused();
    await expect(page.locator(END)).toContainText("That counts as a full day.");
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    await expect(page.getByRole("button", { name: "Back to home", exact: true })).toBeVisible();

    // The day counts in full although no card was answered (D-37).
    await expectDayCounted(page);
    await page.getByRole("button", { name: "Back to home", exact: true }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/");
    await page.goto("/progress");
    await expect(page.locator('[data-days="total"]')).toHaveText("1");
  });

  test("short session: a low-effort lesson", async ({ page }) => {
    const title = LOW_LESSON?.title ?? "";
    expect(title, "manifest title of fx-pitch-answers").toBeTruthy();
    await openHome(page, "low-lesson", "none");
    await page.getByRole("button", { name: SESSION_BUTTON, exact: true }).click();
    await expect(page).toHaveURL(/\/session$/);
    await expect(page.getByRole("heading", { level: 1, name: "Short session" })).toBeFocused();
    await expect(page.locator("[data-session-intro]")).toContainText(
      `One short lesson: “${title}”, about 5 min.`,
    );
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    // The exit comes after the one thing to do, in reading order and on screen (06-UI review fix 3).
    const start = page.getByRole("button", { name: `Start: ${title}`, exact: true });
    const exit = page
      .locator("[data-session-intro]")
      .getByRole("link", { name: ENOUGH, exact: true });
    await expect(exit).toBeVisible();
    const [startBox, exitBox] = await Promise.all([start.boundingBox(), exit.boundingBox()]);
    if (!startBox || !exitBox) throw new Error("no boxes");
    expect(exitBox.y, "That’s enough sits below Start").toBeGreaterThanOrEqual(
      startBox.y + startBox.height,
    );
    expect(
      await page.evaluate(() => {
        const intro = document.querySelector("[data-session-intro]");
        const primary = intro?.querySelector("[data-variant=primary]");
        const link = intro?.querySelector("[data-enough]");
        if (!primary || !link) return false;
        return Boolean(primary.compareDocumentPosition(link) & Node.DOCUMENT_POSITION_FOLLOWING);
      }),
    ).toBe(true);
    await start.click();
    await expect(page).toHaveURL(/\/learn\/fx-pitch-answers\?session=short/);

    // The status line under the breadcrumb, with the standalone link, in focus mode too.
    const note = page.locator("[data-short-session-note]");
    await expect(note).toContainText("Short session.");
    await expect(note.getByRole("link", { name: ENOUGH, exact: true })).toBeVisible();
    const focus = page.getByRole("switch", { name: "Focus mode" });
    await focus.click();
    await expect(focus).toHaveAttribute("aria-checked", "true");
    await expect(note.getByRole("link", { name: ENOUGH, exact: true })).toBeVisible();

    // The line stays when the screen changes: the parameter travels with ?step=.
    await page.getByRole("button", { name: /^Continue/ }).click();
    await expect(page).toHaveURL(/step=see-the-spots/);
    await expect(page).toHaveURL(/session=short/);
    await expect(note).toBeVisible();

    await note.getByRole("link", { name: ENOUGH, exact: true }).click();
    await expect(page).toHaveURL(/\/session\?end=1$/);
    await expect(page.getByRole("heading", { level: 1, name: "Short session done" })).toBeFocused();
    await expect(page.locator(END)).toContainText("That counts as a full day.");
    await expectDayCounted(page);
  });

  test("short session: nothing to offer", async ({ page }) => {
    await openHome(page, "no-session", "none");
    await expect(page.getByRole("button", { name: SESSION_BUTTON })).toHaveCount(0);
    await expect(page.getByText("Short session")).toHaveCount(0);
    await page.goto("/session");
    await expect(
      page.getByRole("heading", { level: 1, name: "Nothing for a short session yet" }),
    ).toBeFocused();
    await expect(
      page.getByText("Finish one lesson and its questions make a short session."),
    ).toBeVisible();
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    await page.getByRole("button", { name: "Back to home", exact: true }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/");
  });

  test("short session: finishing the cards ends it", async ({ page }) => {
    await openHome(page, "reviews-due");
    await page.getByRole("button", { name: SESSION_BUTTON, exact: true }).click();
    const n = 4;
    for (let i = 1; i <= n; i += 1) {
      await expect(page.locator(POSITION)).toHaveText(`Card ${i} of ${n}`);
      await answerRight(page);
      await page.getByRole("button", { name: "Next card", exact: true }).click();
    }
    // The same ending as "That’s enough", reached without pressing it.
    await expect(page.getByRole("heading", { level: 1, name: "Short session done" })).toBeFocused();
    await expect(page.locator(END)).toContainText("That counts as a full day.");
    await expect(page.getByRole("link", { name: ENOUGH })).toHaveCount(0);
    await expectDayCounted(page);
    // Four answered cards and the one short-session unit.
    await expect
      .poll(
        async () =>
          (await rows<{ day: string; units: number }>(page, "studyDays")).find(
            (d) => d.day === "2026-12-10",
          )?.units,
      )
      .toBe(n + 1);
    // The answers were normal reviews.
    const attempts = await rows<{ kind: string }>(page, "attempts");
    expect(attempts.filter((a) => a.kind === "review")).toHaveLength(n);
  });

  test("short session: no time on the pages and no axe violations at 375, 768 and 1440", async ({
    page,
  }) => {
    for (const viewport of KEYBOARD_VIEWPORTS) {
      await page.setViewportSize(viewport);
      const where = `/session at ${viewport.width}`;

      // Home: the quiet button shares the row from 480 px and stacks full width below.
      await openHome(page, "reviews-due");
      const primary = await page.locator("[data-primary]").boundingBox();
      const quiet = await page
        .getByRole("button", { name: SESSION_BUTTON, exact: true })
        .boundingBox();
      if (!primary || !quiet) throw new Error("the home buttons are not on screen");
      if (viewport.width < 480) {
        expect(quiet.y).toBeGreaterThan(primary.y + primary.height - 1);
        expect(quiet.width).toBeGreaterThan(viewport.width - 40);
      } else {
        expect(Math.abs(quiet.y - primary.y)).toBeLessThan(2);
        expect(quiet.x - (primary.x + primary.width)).toBeGreaterThanOrEqual(7);
      }
      await expectNoAxeViolations(page, `${where} home`);

      await page.getByRole("button", { name: SESSION_BUTTON, exact: true }).click();
      await expect(page.locator(POSITION)).toBeVisible();
      await expectNoTime(page);
      await expectNoAxeViolations(page, `${where} card`);

      await page.getByRole("link", { name: ENOUGH, exact: true }).click();
      await expect(page.locator(END)).toBeVisible();
      await settle(page);
      await expectNoTime(page);
      await expectNoAxeViolations(page, `${where} end`);

      await openHome(page, "low-lesson", "none");
      await page.getByRole("button", { name: SESSION_BUTTON, exact: true }).click();
      await expect(page.locator("[data-session-intro]")).toBeVisible();
      await expectNoTime(page, /about 5 min/);
      await expectNoAxeViolations(page, `${where} intro`);

      await openHome(page, "no-session", "none");
      await page.goto("/session");
      await expect(page.locator("[data-session-empty]")).toBeVisible();
      await expectNoAxeViolations(page, `${where} empty`);

      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(wide, `${where}: horizontal scroll`).toBe(false);
    }
  });
});

// ---- One clip as the whole session (08-31, WG-03, D-36, UI-SPEC E14) ---------------------------------
// The low-energy-clip profile has no card, so the picker offers a clip before the low-effort lesson.
// The mission is whichever the build lists first among the unplayed (the fixtures build also holds the
// real Level 1 missions), so these cases never name one: they read it from the page.

const PLAYER = "[data-watch-gym-player]";
const CLIP_SESSION = "[data-session-clip]";
const FINISH = "Finish the session";
const ONE_MORE = "One more clip";

interface Unit {
  day: string;
  units: number;
  lowEnergy: boolean;
}

/** Today's study-day row, once any unit was counted. */
async function today(page: Page): Promise<Unit | undefined> {
  return (await rows<Unit>(page, "studyDays")).find((d) => d.day === "2026-12-10");
}

/** Play the clip, wait for the panel and press "Show the answer": the reveal is on screen. */
async function playAndReveal(page: Page): Promise<void> {
  await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
  await page.getByRole("button", { name: "Play sequence" }).click();
  await expect(page.locator("[data-pitch-panel]")).toHaveAttribute("data-panel-open", "true");
  await page.getByRole("button", { name: "Show the answer" }).click();
  await expect(page.locator("[data-reveal]")).toBeVisible();
}

/**
 * D-37 on the clip page: no timer, no progress bar and no count of what is left. The clip stage's own
 * playback readout is the clip's scene time (a control of the clip, not a session clock), so the stage
 * is left out of the text check.
 */
async function expectClipPageHasNoTime(page: Page): Promise<void> {
  const text = await page.evaluate(() => {
    const main = document.querySelector("main");
    if (!main) return "";
    const copy = main.cloneNode(true) as HTMLElement;
    for (const part of copy.querySelectorAll("[data-clip-stage], [data-reveal-live]"))
      part.remove();
    return copy.textContent ?? "";
  });
  expect(text).not.toMatch(/\d+:\d{2}|left|remaining|\d+ (of|\/) \d+/i);
  await expect(page.locator("[role=timer], progress, [role=progressbar]")).toHaveCount(0);
}

test.describe("short session: one clip", () => {
  test("a clip is the whole session and Finish the session counts the day", async ({ page }) => {
    await openHome(page, "low-energy-clip");
    const button = page.getByRole("button", { name: SESSION_BUTTON, exact: true });
    await expect(button).toBeVisible();
    await button.click();
    await expect(page).toHaveURL(/\/session$/);
    await expect(page.getByRole("heading", { level: 1, name: "Short session" })).toBeFocused();
    // The clip, not the low-effort lesson that is also left (D-36 order).
    await expect(page.locator(CLIP_SESSION)).toBeVisible();
    await expect(page.locator(PLAYER)).toHaveAttribute("data-watch-gym-player", "session");
    await expect(page.locator("[data-session-intro]")).toHaveCount(0);
    await expect(page.locator("[data-mission-question]")).toBeVisible();
    // "That’s enough" is on screen all the time, and the one question is not yet answered.
    await expect(page.getByRole("link", { name: ENOUGH, exact: true })).toBeVisible();
    // The check button comes with an answer, so before the clip is played there is no accent fill.
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(0);

    await playAndReveal(page);
    await expect(page.getByRole("link", { name: ENOUGH, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: ONE_MORE, exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Next clip" })).toHaveCount(0);
    await expect(page.locator('main [data-variant="primary"]')).toHaveCount(1);
    await page.getByRole("button", { name: FINISH, exact: true }).click();

    await expect(page).toHaveURL(/\/session\?end=1$/);
    await expect(page.getByRole("heading", { level: 1, name: "Short session done" })).toBeFocused();
    await expect(page.locator(END)).toContainText("That counts as a full day.");
    await expectDayCounted(page);
    // The clip answer is one short-session unit and the end view the second; never a card.
    await expect.poll(async () => (await today(page))?.units).toBe(2);
    const attempts = await rows<{ kind: string }>(page, "attempts");
    expect(attempts.filter((a) => a.kind === "watch-gym")).toHaveLength(1);
    expect(attempts.filter((a) => a.kind === "review")).toHaveLength(0);
    expect(await rows(page, "cards")).toHaveLength(0);
  });

  test("That’s enough stays on screen through the clip and ends the session as a full day", async ({
    page,
  }) => {
    await openHome(page, "low-energy-clip");
    await page.getByRole("button", { name: SESSION_BUTTON, exact: true }).click();
    await expect(page.locator(CLIP_SESSION)).toBeVisible();
    const enough = page.getByRole("link", { name: ENOUGH, exact: true });
    await expect(enough).toBeVisible();
    // Still there while the clip plays and the panel is open, before any answer.
    await expect(page.locator('[data-clip-stage="ready"]')).toBeVisible();
    await page.getByRole("button", { name: "Play sequence" }).click();
    await expect(page.locator("[data-pitch-panel]")).toHaveAttribute("data-panel-open", "true");
    await expect(enough).toBeVisible();
    await enough.click();
    await expect(page).toHaveURL(/\/session\?end=1$/);
    await expect(page.getByRole("heading", { level: 1, name: "Short session done" })).toBeFocused();
    await expect(page.locator(END)).toContainText("That counts as a full day.");
    await expectDayCounted(page);
    // No answer was given, so no attempt exists, and the day still counts in full (D-37).
    expect(await rows(page, "attempts")).toHaveLength(0);
  });

  test("One more clip plays another clip in the same session mode", async ({ page }) => {
    await openHome(page, "low-energy-clip");
    await page.getByRole("button", { name: SESSION_BUTTON, exact: true }).click();
    const first = await page.locator(PLAYER).getAttribute("data-mission");
    expect(first).toBeTruthy();
    await playAndReveal(page);
    await page.getByRole("button", { name: ONE_MORE, exact: true }).click();
    await expect(page).toHaveURL(/\/watch-gym\/[^/?]+\?low=1$/);
    await expect(page.locator(PLAYER)).toHaveAttribute("data-watch-gym-player", "session");
    // The first clip is played now, so the next unplayed one comes.
    expect(await page.locator(PLAYER).getAttribute("data-mission")).not.toBe(first);
    await expect(page.getByRole("link", { name: ENOUGH, exact: true })).toBeVisible();
    await playAndReveal(page);
    await page.getByRole("button", { name: FINISH, exact: true }).click();
    await expect(page).toHaveURL(/\/session\?end=1$/);
    await expect(page.locator(END)).toContainText("That counts as a full day.");
    await expectDayCounted(page);
    const attempts = await rows<{ kind: string }>(page, "attempts");
    expect(attempts.filter((a) => a.kind === "watch-gym")).toHaveLength(2);
  });

  test("One clip, about 2 min plays in session mode and counts the day as low energy", async ({
    page,
  }) => {
    await openHome(page, "low-energy-clip");
    await page.goto("/watch-gym");
    await page.getByRole("button", { name: "One clip, about 2 min", exact: true }).click();
    await expect(page).toHaveURL(/\/watch-gym\/[^/?]+\?low=1$/);
    await expect(page.locator(PLAYER)).toHaveAttribute("data-watch-gym-player", "session");
    await expect(page.getByRole("link", { name: ENOUGH, exact: true })).toBeVisible();
    await playAndReveal(page);
    await expect(page.getByRole("button", { name: FINISH, exact: true })).toBeVisible();
    // The answer itself counted the day as a short-session unit (lowEnergy), before any Finish.
    await expect.poll(async () => (await today(page))?.lowEnergy).toBe(true);
    await page.getByRole("button", { name: FINISH, exact: true }).click();
    await expect(page).toHaveURL(/\/session\?end=1$/);
    await expectDayCounted(page);
  });

  test("any other clip counts a watch-gym unit and leaves the day as it was", async ({ page }) => {
    await openHome(page, "low-energy-clip");
    await page.goto("/watch-gym/fx-wg-tap");
    await expect(page.locator(PLAYER)).toHaveAttribute("data-watch-gym-player", "page");
    await playAndReveal(page);
    await expect.poll(async () => (await today(page))?.units).toBe(1);
    expect((await today(page))?.lowEnergy).toBe(false);
    // A value other than 1 does not make a low-energy session (T-08-30).
    await page.goto("/watch-gym/fx-wg-zone?low=0");
    await expect(page.locator(PLAYER)).toHaveAttribute("data-watch-gym-player", "page");
  });

  test("the clip session shows no clock, no count and no axe violations at 375, 768 and 1440", async ({
    page,
  }) => {
    for (const viewport of KEYBOARD_VIEWPORTS) {
      await page.setViewportSize(viewport);
      const where = `/session clip at ${viewport.width}`;
      await openHome(page, "low-energy-clip");
      await page.getByRole("button", { name: SESSION_BUTTON, exact: true }).click();
      await expect(page.locator(CLIP_SESSION)).toBeVisible();
      await expectClipPageHasNoTime(page);
      await expectNoAxeViolations(page, `${where} before`);
      await playAndReveal(page);
      await expectClipPageHasNoTime(page);
      await expectNoAxeViolations(page, `${where} revealed`);
      const wide = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(wide, `${where}: horizontal scroll`).toBe(false);
    }
  });
});

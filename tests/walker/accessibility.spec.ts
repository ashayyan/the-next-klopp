// LRN-07, D-42: the accessibility sweep of every screen Phase 6 added, as one spec so the promise
// is checked by machines on every run. Four parts:
//   axe       WCAG 2.2 AA with zero violations on /, /progress, /review, /session, the open import
//             dialog, an open glossary card and an open confusion popover, at 375, 768 and 1440 in
//             both themes.
//   keyboard  a keyboard-only learner completes fx-pitch-answers (?fallback=1), a review queue and a
//             short session; the driver checks that focus follows visual order on every Tab.
//   motion    with reduced motion emulated, answer glyphs, gap lines, popovers and toasts appear in
//             0 ms and nothing runs before input.
//   colour    an achromatopsia capture of a revealed tap-pitch and arrange-shape screen, written to
//             test-results/walker/ for review (never a baseline), and a shape check that "Your
//             answer" and "The answer" differ without colour.
// Runs on the fixtures build on port 4174 only (never 5173). The clock is fixed with `tnk-now` and the
// time zone with Playwright, so the learner day is 2026-12-10 wherever the test runs.
import { expect, type Page, test } from "@playwright/test";
import { ORACLES } from "../oracles/index.ts";
import { keyboardDriver, pointerDriver } from "./drivers.ts";
import { walkedLessons } from "./manifest.ts";
import { installFrameCounter } from "./motion.ts";
import { expectCalm, expectNoAxeViolations, keyboardPass, quizKeys, settle } from "./passes.ts";

const NOW = "2026-12-10T06:00:00.000Z";
/** Before any card of the all-done profile is due: `/review` says "Nothing due today". */
const BEFORE_DUE = "2026-11-20T06:00:00.000Z";
const WIDTHS = [375, 768, 1440] as const;
const THEMES = ["light", "dark"] as const;
const HOME_PROFILES = [
  "fresh",
  "tour-done",
  "mid-lesson",
  "reviews-due",
  "away-8-days",
  "all-done",
] as const;
const CARD = "[data-review-card]";
const POSITION = "[data-review-position]";
const TAP_ITEM = "q-tap-penalty-mark";

test.use({ timezoneId: "Asia/Riyadh" });

/** Seed the profile and the clock, wait for the walker hooks, then open `route` (keeping the clock). */
async function open(page: Page, route: string, profile: string, now = NOW): Promise<void> {
  await page.goto(`/?tnk-profile=${profile}&tnk-now=${now}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  if (route !== "/") await page.goto(route);
  await expect(page.locator("main h1")).toBeVisible();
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

/** The quiz item id of the card on screen. */
async function itemOfCard(page: Page): Promise<string> {
  const id = (await page.locator(CARD).getAttribute("data-review-card")) ?? "";
  return id.split("/")[1] ?? "";
}

/** The button that moves on: "Next card", or "Finish for today" on the last card. */
const moveOn = (page: Page) => page.getByRole("button", { name: /^(Next card|Finish for today)$/ });

/** The interaction oracle of the pitch card on screen. */
async function pitchOracle(page: Page) {
  const itemId = await itemOfCard(page);
  const id = itemId === TAP_ITEM ? "tap-pitch" : "arrange-shape";
  const oracle = ORACLES[id];
  if (!oracle) throw new Error(`no oracle for ${id}`);
  return { itemId, id, oracle };
}

test.describe("accessibility: axe on the Phase 6 screens", () => {
  test.describe.configure({ mode: "parallel" });
  for (const theme of THEMES) {
    test.describe(theme, () => {
      test.use({ colorScheme: theme });
      for (const width of WIDTHS) {
        test(`a11y: axe at ${width} px, ${theme} theme`, async ({ page }) => {
          test.setTimeout(180_000);
          await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
          const where = (screen: string) => `${screen} at ${width} (${theme})`;

          for (const profile of HOME_PROFILES) {
            await open(page, "/", profile);
            // The theme is real: the page paints a dark ground in the dark theme and a light one in the light.
            const dark = await page.evaluate(() => {
              for (const el of [
                document.querySelector("main"),
                document.body,
                document.documentElement,
              ]) {
                const m = el ? getComputedStyle(el).backgroundColor.match(/[\d.]+/g) : null;
                const [r = 0, g = 0, b = 0, a = 1] = (m ?? []).map(Number);
                if (a > 0.5) return (r + g + b) / 3 < 128;
              }
              return false;
            });
            expect(dark, where("/ background is dark")).toBe(theme === "dark");
            await expectNoAxeViolations(page, where(`/ ${profile}`));
          }

          for (const profile of ["fresh", "all-done"]) {
            await open(page, "/progress", profile);
            await expect(
              page.getByRole("heading", { level: 2, name: "Days learned" }),
            ).toBeVisible();
            await expectNoAxeViolations(page, where(`/progress ${profile}`));
          }

          await open(page, "/review", "reviews-due");
          await expect(page.locator(POSITION)).toBeVisible();
          await expectNoAxeViolations(page, where("/review card"));
          const { itemId, quiz } = await keyOfCard(page);
          await ORACLES["quiz-choice"]?.complete(pointerDriver(page), { itemId }, { quiz });
          await expect(page.locator(`${CARD} [data-quiz-result="correct"]`)).toBeVisible();
          await expectNoAxeViolations(page, where("/review checked card"));
          await open(page, "/review", "all-done", BEFORE_DUE);
          await expectNoAxeViolations(page, where("/review nothing due"));

          await open(page, "/session", "reviews-due");
          await expect(page.locator("[data-session-position]")).toBeVisible();
          await expectNoAxeViolations(page, where("/session card"));
          await open(page, "/session", "fresh");
          await expectNoAxeViolations(page, where("/session nothing to offer"));

          // The import dialog: a real exported file (a profile) opens the "Replace?" question in a
          // browser that holds progress (an empty one imports at once, PH-05).
          await open(page, "/progress", "mid-lesson");
          await page
            .locator("[data-import-input]")
            .setInputFiles("tests/walker/profiles/all-done.json");
          const dialog = page.getByRole("alertdialog");
          await expect(dialog).toBeVisible();
          await expectNoAxeViolations(page, where("the import dialog"));
          await page.getByRole("button", { name: "Keep my progress" }).click();
          await expect(dialog).toHaveCount(0);

          await page.goto("/learn/fx-pitch-tools?step=predict-the-area");
          await page.locator("[data-glossary-term]").first().click();
          await expect(page.locator("[data-glossary-card]")).toBeVisible();
          await expectNoAxeViolations(page, where("an open glossary card"), { overlay: true });
          await page.keyboard.press("Escape");

          // A step with no playing scene: axe then reads a still page (a moving scene label can change between its two reads).
          await page.goto("/learn/fx-pitch-tools?step=predict-the-area");
          await page.getByRole("button", { name: "I'm confused here" }).click();
          await expect(page.getByRole("heading", { name: "What's confusing here?" })).toBeVisible();
          await expectNoAxeViolations(page, where("an open confusion popover"), { overlay: true });
        });
      }
    });
  }
});

/** Phase 7 (07-21, GOLD-02): one state of a new screen, set up by `show`, judged by axe and the one-primary rule. */
interface Phase7State {
  name: string;
  /** Opens the screen and waits until it has rested. */
  show: (page: Page) => Promise<void>;
  /** A popover or dialog lies over page text, so axe cannot decide the contrast behind it. */
  overlay?: boolean;
}

const PRIMARY = "[data-primary]:visible";
const MAP_ROW = '[data-concept="formation-notation"] [data-concept-row]';
const MAP_POPOVER = '[data-concept-popover="formation-notation"]';
const PLACEMENT_FEEDBACK = "[data-placement-feedback]";
const PLACEMENT_QUESTION = "[data-placement-question]";

/** "Not sure yet" on `count` questions, moving on after each one. */
async function notSureThrough(page: Page, count: number): Promise<void> {
  for (let n = 0; n < count; n += 1) {
    await page.locator("[data-not-sure]").click();
    await expect(page.locator(PLACEMENT_FEEDBACK)).toBeVisible();
    await page.locator(PRIMARY).click();
  }
}

const PHASE7_STATES: readonly Phase7State[] = [
  {
    name: "/start/placement fresh",
    show: async (page) => {
      await open(page, "/start/placement", "fresh");
      await expect(page.locator("main h1")).toHaveText("Find your starting point");
    },
  },
  {
    name: "/start/placement placement-mid",
    show: async (page) => {
      await open(page, "/start/placement", "placement-mid");
      await expect(page.locator("main h1")).toHaveText("Find your starting point");
    },
  },
  {
    name: "a placement choice item",
    show: async (page) => {
      await open(page, "/start/placement/the-game", "fresh");
      await expect(page.locator(PLACEMENT_QUESTION)).toBeVisible();
    },
  },
  {
    name: "a placement choice item with its feedback",
    show: async (page) => {
      await open(page, "/start/placement/the-game", "fresh");
      await page.locator("[data-not-sure]").click();
      await expect(page.locator(PLACEMENT_FEEDBACK)).toBeVisible();
    },
  },
  {
    name: "a placement pitch item",
    show: async (page) => {
      await open(page, "/start/placement/the-game", "fresh");
      await expect(page.locator(PLACEMENT_QUESTION)).toBeVisible();
      await notSureThrough(page, 2);
      await expect(page.locator(PLACEMENT_QUESTION)).toBeVisible();
      await expect(page.locator("[data-tap-pitch], [data-pitch]").first()).toBeVisible();
    },
  },
  {
    name: "/start/placement/map empty",
    show: async (page) => {
      await open(page, "/start/placement/map", "fresh");
      await expect(page.locator("main h1")).toBeVisible();
    },
  },
  {
    name: "/start/placement/map placement-one-part with the PFSA card",
    show: async (page) => {
      await open(page, "/start/placement/map", "placement-one-part");
      await expect(page.locator("[data-pfsa-card]")).toBeVisible();
    },
  },
  {
    name: "/start/placement/map placement-all",
    show: async (page) => {
      await open(page, "/start/placement/map", "placement-all");
      await expect(page.locator("[data-pfsa-answer]")).toHaveCount(2);
    },
  },
  {
    name: "/start/placement/map with a concept popover open",
    overlay: true,
    show: async (page) => {
      await open(page, "/start/placement/map", "placement-one-part");
      await page.getByRole("button", { name: "Skip this question" }).click();
      await expect(page.locator("[data-pfsa-card]")).toHaveCount(0);
      await page.locator(MAP_ROW).click();
      await expect(page.locator(MAP_POPOVER)).toBeVisible();
    },
  },
  {
    name: "/goals fresh",
    show: async (page) => {
      await open(page, "/goals", "fresh");
      await expect(page.locator("[data-goals-loading]")).toHaveCount(0);
    },
  },
  {
    name: "/goals goals-filled",
    show: async (page) => {
      await open(page, "/goals", "goals-filled");
      await expect(page.locator("[data-goals-loading]")).toHaveCount(0);
    },
  },
  {
    name: "/roles goals-set",
    show: async (page) => {
      await open(page, "/roles", "goals-set");
      await expect(page.locator("[data-role-card]")).toBeVisible();
    },
  },
  {
    name: "/roles goals-set, list view",
    show: async (page) => {
      await open(page, "/roles", "goals-set");
      const list = page.getByRole("switch", { name: "List view" });
      // The list is the only view below 1024 px; the switch exists where the chart does.
      if (await list.isVisible()) await list.click();
      await expect(page.locator("[data-role-row]")).toHaveCount(15);
    },
  },
  {
    name: "/tracks/t00-start-here",
    show: async (page) => {
      await open(page, "/tracks/t00-start-here", "fresh");
    },
  },
  {
    name: "/tracks/t00-start-here placement-all",
    show: async (page) => {
      await open(page, "/tracks/t00-start-here", "placement-all");
    },
  },
  {
    name: "/ tour-done",
    show: async (page) => {
      await open(page, "/", "tour-done");
    },
  },
];

test.describe("accessibility: axe on the Phase 7 screens", () => {
  test.describe.configure({ mode: "parallel" });
  for (const theme of THEMES) {
    test.describe(theme, () => {
      test.use({ colorScheme: theme });
      for (const width of WIDTHS) {
        test(`a11y: axe on the Start Here screens at ${width} px, ${theme} theme`, async ({
          page,
        }) => {
          test.setTimeout(240_000);
          await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
          for (const state of PHASE7_STATES) {
            const where = `${state.name} at ${width} (${theme})`;
            await state.show(page);
            await expectNoAxeViolations(page, where, { overlay: state.overlay });
            const primaries = await page.locator(PRIMARY).count();
            expect(primaries, `${where}: at most one visible [data-primary]`).toBeLessThanOrEqual(
              1,
            );
          }
        });
      }
    });
  }
});

test.describe("accessibility: keyboard only", () => {
  test("keyboard: fx-pitch-answers on the text versions, in visual order", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const lesson = walkedLessons().find((l) => l.id === "fx-pitch-answers");
    if (!lesson) throw new Error("fx-pitch-answers is not in the manifest");
    await keyboardPass(page, lesson);
  });

  test("keyboard: a review queue of pitch cards", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/review", "reviews-pitch");
    const d = keyboardDriver(page);
    const toggle = page.getByRole("switch", { name: "Text version" });
    for (const i of [1, 2]) {
      await expect(page.locator(POSITION)).toHaveText(`Card ${i} of 2 today`);
      const { itemId, oracle } = await pitchOracle(page);
      if (i === 1) {
        await d.tabTo(toggle);
        await d.press("Space");
      }
      await expect(toggle).toBeChecked();
      await oracle.complete(d, { itemId }, { quiz: [] });
      await oracle.assertDone(page, { itemId });
      await d.tabTo(moveOn(page));
      await d.press("Enter");
    }
    await expect(page.getByRole("heading", { level: 1, name: "Done for today" })).toBeFocused();
  });

  test("keyboard: a short session", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/", "reviews-due");
    const d = keyboardDriver(page);
    await d.tabTo(page.getByRole("button", { name: "Short session, about 4 min", exact: true }));
    await d.press("Enter");
    await expect(page).toHaveURL(/\/session$/);
    for (let i = 1; i <= 4; i += 1) {
      await expect(page.locator("[data-session-position]")).toHaveText(`Card ${i} of 4`);
      const { itemId, quiz } = await keyOfCard(page);
      await ORACLES["quiz-choice"]?.complete(d, { itemId }, { quiz });
      await d.tabTo(page.getByRole("button", { name: "Next card", exact: true }));
      await d.press("Enter");
    }
    await expect(page.getByRole("heading", { level: 1, name: "Short session done" })).toBeFocused();
  });
});

test.describe("accessibility: reduced motion", () => {
  test.use({ reducedMotion: "reduce" });

  test("motion: revealed pitch answers, gap lines and checked cards show in 0 ms", async ({
    context,
    page,
  }) => {
    await installFrameCounter(context);
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, "/review", "reviews-pitch");
    await expectCalm(page, "review pitch card on load");
    for (const i of [1, 2]) {
      await expect(page.locator(POSITION)).toHaveText(`Card ${i} of 2 today`);
      const { itemId, id, oracle } = await pitchOracle(page);
      await oracle.complete(pointerDriver(page), { itemId }, { quiz: [] });
      await oracle.assertDone(page, { itemId });
      await expectCalm(page, `revealed ${id}`);
      await expect(page.locator('[data-glyph="answer-key"]').first()).toBeVisible();
      await moveOn(page).click();
    }
    await expectCalm(page, "done for today");
  });

  test("motion: popovers open and a toast shows in 0 ms", async ({ context, page }) => {
    await installFrameCounter(context);
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto("/learn/fx-pitch-tools?step=predict-the-area");
    await page.locator("[data-glossary-term]").first().click();
    await expect(page.locator("[data-glossary-card]")).toBeVisible();
    await expectCalm(page, "an open glossary card");
    await page.keyboard.press("Escape");

    await page.goto("/learn/fx-pitch-tools?step=see-the-pitch");
    await page.getByRole("button", { name: "I'm confused here" }).click();
    await expect(page.getByRole("heading", { name: "What's confusing here?" })).toBeVisible();
    await expectCalm(page, "an open confusion popover");
    await page.keyboard.press("Escape");

    await page.goto("/progress");
    await expect(page.getByRole("heading", { level: 1, name: "Your progress" })).toBeVisible();
    await expectCalm(page, "progress on load");
    await page.getByRole("button", { name: "Export progress" }).click();
    await expect(page.getByText("Progress exported.")).toBeVisible();
    await expectCalm(page, "a toast");
  });
});

test.describe("accessibility: colour", () => {
  test("colour: achromatopsia keeps Your answer and The answer apart by shape", async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page, "/review", "reviews-pitch");
    const cdp = await page.context().newCDPSession(page);
    for (const i of [1, 2]) {
      await expect(page.locator(POSITION)).toHaveText(`Card ${i} of 2 today`);
      const { itemId, id, oracle } = await pitchOracle(page);
      await oracle.complete(pointerDriver(page), { itemId }, { quiz: [] });
      await oracle.assertDone(page, { itemId });
      await settle(page);

      // Shape, not colour: the two glyph kinds are drawn with different SVG parts or geometry.
      const shapes = await page.evaluate(() => {
        const parts = (kind: string) =>
          [...document.querySelectorAll(`[data-glyph="${kind}"]`)]
            .map((g) =>
              [...g.querySelectorAll("circle, rect, polygon, path, line, ellipse")]
                .map(
                  (el) =>
                    `${el.tagName}:${el.getAttribute("d") ?? el.getAttribute("points") ?? ""}`,
                )
                .join("|"),
            )
            .filter((s) => s !== "");
        return { yours: parts("answer-yours"), key: parts("answer-key") };
      });
      expect(shapes.yours.length, `${id}: Your answer is drawn`).toBeGreaterThan(0);
      expect(shapes.key.length, `${id}: The answer is drawn`).toBeGreaterThan(0);
      expect(
        shapes.key.every((s) => !shapes.yours.includes(s)),
        `${id}: The answer is not drawn like Your answer`,
      ).toBe(true);

      await cdp.send("Emulation.setEmulatedVisionDeficiency", { type: "achromatopsia" });
      await page.screenshot({
        path: testInfo.outputPath(`achromatopsia-${id}.png`),
        fullPage: true,
      });
      await cdp.send("Emulation.setEmulatedVisionDeficiency", { type: "none" });
      await moveOn(page).click();
    }
  });
});

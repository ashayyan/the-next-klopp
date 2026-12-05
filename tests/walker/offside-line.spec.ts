import { expect, type Page, test } from "@playwright/test";
import { offsideLineProps } from "../../src/interactions/schemas.ts";
import { assertDone, complete } from "../oracles/offside-line.ts";
import { keyboardDriver, pointerDriver } from "./drivers.ts";
import { expectNoAxeViolations } from "./passes.ts";

const ROUTE = "/learn/fx-pitch-tools?step=touch-offside-line";
const ROOT = '[data-interaction="offside-line"] [data-offside-line]';
const PROPS = offsideLineProps.parse({
  mode: "position",
  preset: "ahead",
  prompt: "Drag the attacker and read when the Law calls it an offside position.",
});

async function open(page: Page, text = false) {
  await page.goto(text ? `${ROUTE}&fallback=1` : ROUTE);
  const root = page.locator(ROOT);
  await root.waitFor();
  return root;
}

test.describe("offside-line position mode", () => {
  for (const width of [375, 768, 1440]) {
    test(`pointer completes the fixture step at ${width}px with axe clean`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
      await open(page);
      await complete(pointerDriver(page), PROPS);
      await assertDone(page, PROPS);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await page.evaluate(() =>
        document.querySelector("[data-interaction-readout]")?.scrollIntoView({ block: "center" }),
      );
      await expectNoAxeViolations(page, `offside-line pointer at ${width}`);
    });

    test(`keyboard completes the fixture step at ${width}px with axe clean`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
      await open(page);
      await complete(keyboardDriver(page), PROPS);
      await assertDone(page, PROPS);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await page.evaluate(() =>
        document.querySelector("[data-interaction-readout]")?.scrollIntoView({ block: "center" }),
      );
      await expectNoAxeViolations(page, `offside-line keyboard at ${width}`);
    });

    test(`text version completes the fixture step at ${width}px with axe clean`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
      const root = await open(page, true);
      await expect(root).toHaveAttribute("data-version", "text");
      await expect(root.locator("[data-pitch]")).toHaveCount(0);
      await complete(keyboardDriver(page), PROPS);
      await assertDone(page, PROPS);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      ).toBe(true);
      await expectNoAxeViolations(page, `offside-line text at ${width}`);
    });
  }

  test("arrow keys cross the line in both directions and Shift makes a 1 m jump", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    const root = await open(page);
    const attacker = root.locator("[data-offside-draggable='attacker']");
    await attacker.focus();
    for (let i = 0; i < 14; i += 1) await page.keyboard.press("ArrowLeft");
    await expect(root).toHaveAttribute("data-verdict", "short");
    await page.keyboard.press("Shift+ArrowRight");
    await expect(root).toHaveAttribute("data-verdict", "offside-position");
  });
});

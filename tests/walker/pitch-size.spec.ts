// pitch-size beyond the oracle (07-04): what the walker's pointer and keyboard passes cannot reach.
// The start state, the stepper clamps and their limit sentences, the Law 1 and international
// switches at the real values, the handle by pointer and by keyboard (1 m, Shift 5 m, no other key),
// the frame that never rescales, the live region that stays quiet during a drag, and the handle
// staying inside the pitch at the three review widths. Runs on the fixtures build on port 4174 only
// (never 5173), against the golden lesson's touch step.
import { expect, type Page, test } from "@playwright/test";
import { announcement, handleName } from "../../src/interactions/pitch-size/model.ts";
import { cornerScreenPoint, currentSize, dragCornerTo } from "../oracles/pitch-size.ts";
import { expectNoAxeViolations } from "./passes.ts";

const TOUCH = "/learn/pitch-dimensions?step=touch-drag-corner";
const ROOT = '[data-interaction="pitch-size"] [data-pitch-size]';

async function open(page: Page) {
  await page.goto(TOUCH);
  const root = page.locator(ROOT);
  await root.waitFor();
  return root;
}

async function typeInto(page: Page, label: string, value: string) {
  const field = page.locator(ROOT).getByLabel(label, { exact: true });
  await field.fill(value);
  await field.blur();
}

const LENGTH = "Touchline length (m)";
const WIDTH = "Goal line length (m)";

test.describe("pitch-size start and steppers", () => {
  test("pitch-size: starts at 90 m by 45 m, never already 105 by 68", async ({ page }) => {
    const root = await open(page);
    const readout = root.locator("[data-interaction-readout]");
    await expect(root.locator("[data-readout-size]")).toHaveText("90 m by 45 m");
    await expect(readout).not.toContainText("matches 105 m by 68 m");
    await expect(root).not.toHaveAttribute("data-done", "true");
    await expect(page.locator("[data-pitch-corner]")).toHaveAttribute(
      "aria-label",
      "Pitch corner: 90 m by 45 m. Use the arrow keys to resize.",
    );
  });

  test("pitch-size: 130 in the touchline stepper becomes 120 with the touchline limit sentence", async ({
    page,
  }) => {
    const root = await open(page);
    await typeInto(page, LENGTH, "130");
    const readout = root.locator("[data-interaction-readout]");
    await expect(root.locator("[data-readout-size]")).toHaveText("120 m by 45 m");
    await expect(readout).toContainText("This is the Law 1 limit: touchlines are 90–120 m.");
    await expect(root.getByLabel(LENGTH, { exact: true })).toHaveValue("120");
  });

  test("pitch-size: 90 by 90 typed becomes 90 by 89 with the adjacency sentence", async ({
    page,
  }) => {
    const root = await open(page);
    await typeInto(page, WIDTH, "90");
    const readout = root.locator("[data-interaction-readout]");
    await expect(root.locator("[data-readout-size]")).toHaveText("90 m by 89 m");
    await expect(readout).toContainText("Touchlines must be longer than goal lines.");
    await expect(page.locator("[data-pitch-corner]")).toHaveAttribute(
      "aria-label",
      handleName({ length: 90, width: 89 }),
    );
  });

  test("pitch-size: the international line switches at 100 by 64 and not at 99 by 64", async ({
    page,
  }) => {
    const root = await open(page);
    const readout = root.locator("[data-interaction-readout]");
    await typeInto(page, LENGTH, "100");
    await typeInto(page, WIDTH, "64");
    await expect(root.locator("[data-readout-size]")).toHaveText("100 m by 64 m");
    await expect(readout).toContainText("International matches: allowed.");
    await typeInto(page, LENGTH, "99");
    await expect(root.locator("[data-readout-size]")).toHaveText("99 m by 64 m");
    await expect(readout).toContainText("International matches: not allowed.");
    await typeInto(page, LENGTH, "110");
    await typeInto(page, WIDTH, "75");
    await expect(readout).toContainText("International matches: allowed.");
    await typeInto(page, LENGTH, "111");
    await expect(root.locator("[data-readout-size]")).toHaveText("111 m by 75 m");
    await expect(readout).toContainText("International matches: not allowed.");
  });

  test("pitch-size: the Premier League line says matches only at 105 by 68", async ({ page }) => {
    const root = await open(page);
    const readout = root.locator("[data-interaction-readout]");
    await typeInto(page, LENGTH, "105");
    await typeInto(page, WIDTH, "68");
    await expect(readout).toContainText("Premier League Rule K.17: matches 105 m by 68 m.");
    await expect(root).toHaveAttribute("data-done", "true");
    await typeInto(page, WIDTH, "69");
    await expect(readout).toContainText("1 m wider than 105 m by 68 m");
  });
});

test.describe("pitch-size zones and legend", () => {
  test("pitch-size: the two zones carry their chips and the legend names the handle and each zone", async ({
    page,
  }) => {
    const root = await open(page);
    await expect(root.locator('[data-glyph="zone"]')).toHaveCount(2);
    await expect(root.locator('[data-part="zone-label"]')).toHaveText([
      "Law 1: the corner can sit here",
      "International matches",
    ]);
    const legend = page.locator("[data-legend]");
    await expect(legend.locator('[data-legend-entry="corner-handle"]')).toContainText(
      "Pitch corner (drag it)",
    );
    // One legend entry per zone, each with its own edge dash (ADR 0021); no generic Zone entry.
    await expect(legend.locator('[data-legend-entry="zone-law1"]')).toContainText("Law 1 zone");
    await expect(legend.locator('[data-legend-entry="zone-international"]')).toContainText(
      "International zone",
    );
    await expect(legend.locator('[data-legend-entry="zone"]')).toHaveCount(0);
    await expect(root.locator('[data-zone="law1"] polygon')).toHaveAttribute(
      "stroke-dasharray",
      "4 3",
    );
    await expect(root.locator('[data-zone="international"] polygon')).toHaveAttribute(
      "stroke-dasharray",
      "8 3 2 3",
    );
    // No answer or highlight glyph on a pitch-size screen (ADR 0016).
    await expect(page.locator('[data-glyph="answer-yours"], [data-glyph="highlight"]')).toHaveCount(
      0,
    );
    await expectNoAxeViolations(page, "pitch-size at start");
  });
});

test.describe("pitch-size corner handle by pointer", () => {
  test("pitch-size: dragging the corner to 105 by 68 updates the readout and the handle name", async ({
    page,
  }) => {
    const root = await open(page);
    await dragCornerTo(page, root, { x: 105, y: 68 });
    await expect(root.locator("[data-readout-size]")).toHaveText("105 m by 68 m");
    await expect(page.locator("[data-pitch-corner]")).toHaveAttribute(
      "aria-label",
      handleName({ length: 105, width: 68 }),
    );
    await expect(root).toHaveAttribute("data-done", "true");
    expect(await currentSize(root)).toEqual({ length: 105, width: 68 });
    await expectNoAxeViolations(page, "pitch-size after a drag");
  });

  test("pitch-size: a drag far outside the frame clamps to the Law 1 polygon", async ({ page }) => {
    const root = await open(page);
    const hit = root.locator("[data-pitch-corner] [data-hit]");
    const box = await hit.boundingBox();
    if (!box) throw new Error("no handle box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 2000, box.y + 2000, { steps: 8 });
    await page.mouse.up();
    expect(await currentSize(root)).toEqual({ length: 120, width: 90 });
    // Back to the top-left of the frame: the smallest legal corner, never smaller. The grown handle
    // can sit below the first screen since the Section type steps (Phase 11), so bring it into view
    // first: a pointer cannot press what is off screen.
    await root.locator("[data-pitch-corner] [data-hit]").scrollIntoViewIfNeeded();
    const again = await root.locator("[data-pitch-corner] [data-hit]").boundingBox();
    if (!again) throw new Error("no handle box");
    await page.mouse.move(again.x + again.width / 2, again.y + again.height / 2);
    await page.mouse.down();
    await page.mouse.move(again.x - 3000, again.y - 3000, { steps: 8 });
    await page.mouse.up();
    expect(await currentSize(root)).toEqual({ length: 90, width: 45 });
  });

  test("pitch-size: the live region stays quiet during a drag and speaks on release", async ({
    page,
  }) => {
    const root = await open(page);
    const live = root.locator("[data-readout-announcement]");
    await expect(live).toHaveText("");
    const target = await cornerScreenPoint(root, { x: 105, y: 68 });
    const box = await root.locator("[data-pitch-corner] [data-hit]").boundingBox();
    if (!box) throw new Error("no handle box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x, target.y, { steps: 10 });
    await expect(root.locator("[data-readout-size]")).toHaveText("105 m by 68 m");
    await expect(live, "nothing is announced mid-drag").toHaveText("");
    await page.mouse.up();
    await expect(live).toHaveText(announcement({ length: 105, width: 68 }));
  });

  test("pitch-size: the frame never rescales while the pitch grows", async ({ page }) => {
    const root = await open(page);
    const svg = root.locator("[data-pitch] svg").last();
    const before = await svg.getAttribute("viewBox");
    const box = await root.locator("[data-pitch]").boundingBox();
    await dragCornerTo(page, root, { x: 120, y: 90 });
    expect(await svg.getAttribute("viewBox")).toBe(before);
    const after = await root.locator("[data-pitch]").boundingBox();
    expect(after?.width).toBe(box?.width);
    expect(after?.height).toBe(box?.height);
  });
});

test.describe("pitch-size corner handle by keyboard", () => {
  test("pitch-size: arrows move 1 m, Shift+arrows 5 m, mapped through the screen", async ({
    page,
  }) => {
    const root = await open(page);
    const handle = page.locator("[data-pitch-corner]");
    await handle.focus();
    await page.keyboard.press("ArrowRight");
    expect(await currentSize(root)).toEqual({ length: 91, width: 45 });
    await page.keyboard.press("Shift+ArrowRight");
    expect(await currentSize(root)).toEqual({ length: 96, width: 45 });
    await page.keyboard.press("ArrowDown");
    expect(await currentSize(root)).toEqual({ length: 96, width: 46 });
    await page.keyboard.press("Shift+ArrowDown");
    expect(await currentSize(root)).toEqual({ length: 96, width: 51 });
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowLeft");
    expect(await currentSize(root)).toEqual({ length: 95, width: 50 });
    await expect(handle).toHaveAttribute("aria-label", handleName({ length: 95, width: 50 }));
    // The run of presses is announced once, after the last one.
    await expect(root.locator("[data-readout-announcement]")).toHaveText(
      announcement({ length: 95, width: 50 }),
    );
  });

  test("pitch-size: no other key acts, and a nudge stops at the Law 1 edge", async ({ page }) => {
    const root = await open(page);
    const handle = page.locator("[data-pitch-corner]");
    await handle.focus();
    for (const key of ["a", "w", "Enter", "Space", "+", "Home"]) await page.keyboard.press(key);
    expect(await currentSize(root)).toEqual({ length: 90, width: 45 });
    // At the smallest corner, left and up do nothing.
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowUp");
    expect(await currentSize(root)).toEqual({ length: 90, width: 45 });
    // The first press the other way still moves exactly one metre (no stale clamp).
    await page.keyboard.press("ArrowRight");
    expect(await currentSize(root)).toEqual({ length: 91, width: 45 });
    // Shift+down from 45 walks to 90, then the goal line stops one metre under the touchline.
    for (let i = 0; i < 12; i++) await page.keyboard.press("Shift+ArrowDown");
    expect(await currentSize(root)).toEqual({ length: 91, width: 90 });
    await page.keyboard.press("ArrowLeft");
    expect(await currentSize(root)).toEqual({ length: 90, width: 89 });
  });
});

test.describe("pitch-size at the review widths", () => {
  for (const width of [375, 768, 1440]) {
    test(`pitch-size: the handle and the frame stay inside the pitch at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
      const root = await open(page);
      const pitch = root.locator("[data-pitch]");
      await pitch.scrollIntoViewIfNeeded();
      const frame = await pitch.boundingBox();
      if (!frame) throw new Error("no pitch box");
      const check = async (label: string) => {
        const handle = await root.locator("[data-pitch-corner] [data-part='handle']").boundingBox();
        if (!handle) throw new Error("no handle box");
        expect(handle.x, `${label}: left`).toBeGreaterThanOrEqual(frame.x - 1);
        expect(handle.y, `${label}: top`).toBeGreaterThanOrEqual(frame.y - 1);
        expect(handle.x + handle.width, `${label}: right`).toBeLessThanOrEqual(
          frame.x + frame.width + 1,
        );
        expect(handle.y + handle.height, `${label}: bottom`).toBeLessThanOrEqual(
          frame.y + frame.height + 1,
        );
      };
      await check("start");
      // Both zone chips (and nothing else with text on the pitch) stay inside the pitch SVG.
      const chips = root.locator('[data-part="zone-label"]');
      await expect(chips).toHaveCount(2);
      for (let i = 0; i < 2; i++) {
        const chip = await chips.nth(i).boundingBox();
        if (!chip) throw new Error("no chip box");
        expect(chip.x, `chip ${i}: left`).toBeGreaterThanOrEqual(frame.x - 1);
        expect(chip.y, `chip ${i}: top`).toBeGreaterThanOrEqual(frame.y - 1);
        expect(chip.x + chip.width, `chip ${i}: right`).toBeLessThanOrEqual(
          frame.x + frame.width + 1,
        );
        expect(chip.y + chip.height, `chip ${i}: bottom`).toBeLessThanOrEqual(
          frame.y + frame.height + 1,
        );
      }
      await dragCornerTo(page, root, { x: 105, y: 68 });
      await check("105 by 68");
      await expect(root).toHaveAttribute(
        "data-orientation",
        width < 480 ? "vertical" : "horizontal",
      );
    });
  }
});

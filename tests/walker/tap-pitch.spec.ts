// tap-pitch beyond the oracle (06-08): what the walker's pointer pass and the text-version keyboard
// pass cannot reach. The main version by keyboard (the "Your answer" handle), the error line, the
// context scene paused before the decision, and a click on a vertical pitch. Runs on the fixtures
// build on port 4174 only (never 5173), against the fx-pitch-answers lesson.
import { expect, type Page, test } from "@playwright/test";
import { UNPLACED_NAME } from "../../src/interactions/tap-pitch/TapPitch.tsx";
import { expectNoAxeViolations } from "./passes.ts";

const CENTRE = "/learn/fx-pitch-answers?step=touch-the-centre";
const PREDICT = "/learn/fx-pitch-answers?step=predict-the-pass";
const ROOT = '[data-interaction="tap-pitch"] [data-tap-pitch]';

interface Driver {
  answerState: string;
  tap: { x: number; y: number } | null;
  t: number;
}

async function driver(page: Page): Promise<Driver> {
  const text = await page.locator(ROOT).getAttribute("data-tap-pitch");
  return JSON.parse(text ?? "null") as Driver;
}

test.describe("tap-pitch main version by keyboard", () => {
  test("the handle starts unplaced, arrows place and move it, Check answer reveals", async ({
    page,
  }) => {
    await page.goto(CENTRE);
    const handle = page.locator("[data-answer-handle]");
    await expect(handle).toBeVisible();
    await expect(handle, "named as not placed yet").toHaveAttribute("aria-label", UNPLACED_NAME);
    await expect(page.locator(ROOT)).toHaveAttribute("data-answer-state", "empty");
    await expect(
      page.locator('[data-tap-board] [data-glyph="answer-yours"][data-variant="unplaced"]'),
      "dashed outline on the centre spot",
    ).toHaveCount(1);
    await expect(page.locator('[data-tap-board] [data-glyph="answer-key"]')).toHaveCount(0);

    await handle.focus();
    await expectNoAxeViolations(page, "tap-pitch handle focused");
    // The first arrow places it one metre from the centre spot; the next one brings it back.
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(ROOT)).toHaveAttribute("data-answer-state", "placed");
    await expect(handle).toHaveAttribute(
      "aria-label",
      /^Your answer, x 53\.5 metres, y 34\.0 metres/,
    );
    await page.keyboard.press("ArrowLeft");
    await expect(handle).toHaveAttribute(
      "aria-label",
      /^Your answer, x 52\.5 metres, y 34\.0 metres/,
    );
    // No single-character shortcut: a letter, Enter and Space change nothing.
    for (const key of ["a", "Enter", "Space"]) await page.keyboard.press(key);
    await expect(handle).toHaveAttribute("aria-label", /x 52\.5 metres, y 34\.0 metres/);
    expect((await driver(page)).answerState).toBe("placed");

    await page.getByRole("button", { name: "Check answer", exact: true }).focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(ROOT)).toHaveAttribute("data-answer-state", "checked");
    await expect(page.locator("[data-tap-feedback]"), "focus moves to the panel").toBeFocused();
    await expect(page.locator("[data-tap-feedback] [data-quiz-feedback]")).toHaveText("Correct");
    await expect(page.locator("[data-answer-handle]"), "the handle is gone").toHaveCount(0);
    await expectNoAxeViolations(page, "tap-pitch checked by keyboard");
  });

  test("Check answer with nothing placed shows the error and leaves focus where it was", async ({
    page,
  }) => {
    await page.goto(CENTRE);
    const check = page.getByRole("button", { name: "Check answer", exact: true });
    await check.focus();
    await page.keyboard.press("Enter");
    const error = page.locator("[data-tap-error]");
    await expect(error).toHaveText("Pick a spot first.");
    await expect(page.locator(ROOT)).toHaveAttribute("data-answer-state", "empty");
    await expect(check, "focus stays put").toBeFocused();
    const id = await error.getAttribute("id");
    expect(await check.getAttribute("aria-describedby")).toBe(id);
    expect(await page.locator("[data-answer-handle]").getAttribute("aria-describedby")).toContain(
      id ?? "never",
    );
    await expectNoAxeViolations(page, "tap-pitch error");
    // Placing an answer clears the error.
    await page.locator("[data-answer-handle]").focus();
    await page.keyboard.press("ArrowRight");
    await expect(error).toHaveCount(0);
  });
});

test.describe("tap-pitch context scene", () => {
  test("is paused at the event before the decision and hides the pass to predict", async ({
    page,
  }) => {
    await page.goto(PREDICT);
    const root = page.locator(ROOT);
    await expect(page.locator('[data-tap-board] [data-layer="scene"]')).toBeVisible();
    // Paused at the pass event, read from the scene's own events: 11.48 s is events[6].
    expect((await driver(page)).t).toBe(11.48);
    // Six earlier passes are drawn; the seventh, the one to predict, is not.
    await expect(page.locator('[data-tap-board] [data-layer="events"] > *')).toHaveCount(6);
    await expect(page.locator('[data-tap-board] [data-glyph="answer-key"]')).toHaveCount(0);
    // The scene's source line (CC-BY attribution) sits under the pitch.
    await expect(page.locator("[data-tap-board]")).toContainText("Licence: CC-BY-4.0");
    // No playback bar: nothing moves.
    await expect(root.getByRole("slider")).toHaveCount(0);
    await expectNoAxeViolations(page, "tap-pitch context scene");
  });

  test("a wrong tap reveals the key, the gap line and the gap in words", async ({ page }) => {
    await page.goto(PREDICT);
    const root = page.locator(ROOT);
    await root.waitFor();
    await root.locator("[data-tap-board]").scrollIntoViewIfNeeded();
    // 20 m short of the receiver: well outside the 5 m tolerance.
    const client = await page.evaluate(() => {
      const g = document.querySelector<SVGGElement>(
        '[data-interaction="tap-pitch"] [data-canonical-root]',
      );
      const m = g?.getScreenCTM();
      if (!g || !m) return null;
      const p = new DOMPoint(62, 20).matrixTransform(m);
      return { x: p.x, y: p.y };
    });
    if (!client) throw new Error("no canonical root");
    await page.mouse.click(client.x, client.y);
    await expect(root.locator("[data-tap-readout]")).toContainText("Your answer:");
    await root.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(root.locator("[data-quiz-feedback]").first()).toHaveText(
      "Not quite — here is the answer",
    );
    await expect(root.locator("[data-tap-gap]")).toHaveText(/^About \d+ m short of the spot\.$/);
    await expect(page.locator('[data-tap-board] [data-glyph="gap"]')).toHaveCount(1);
    await expect(page.locator('[data-tap-board] [data-glyph="answer-key"]')).toHaveCount(1);
    await expect(page.locator('[data-tap-board] [data-glyph="answer-yours"]')).toHaveCount(1);
    await expectNoAxeViolations(page, "tap-pitch wrong answer revealed");
  });
});

test.describe("tap-pitch on a vertical pitch", () => {
  test("a click lands in canonical metres and the attack line names the top of the pitch", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(CENTRE);
    await expect(page.locator("[data-attack-line]")).toHaveText(
      "Your team attacks towards the top of the pitch.",
    );
    await page.locator("[data-tap-board]").scrollIntoViewIfNeeded();
    const client = await page.evaluate(() => {
      const g = document.querySelector<SVGGElement>(
        '[data-interaction="tap-pitch"] [data-canonical-root]',
      );
      const m = g?.getScreenCTM();
      if (!g || !m) return null;
      const p = new DOMPoint(66, 60).matrixTransform(m);
      return { x: p.x, y: p.y };
    });
    if (!client) throw new Error("no canonical root");
    await page.mouse.click(client.x, client.y);
    const tap = (await driver(page)).tap;
    expect(tap?.x ?? 0).toBeCloseTo(66, 0);
    expect(tap?.y ?? 0).toBeCloseTo(60, 0);
    // One tap places once: the handle's click does not also reach the pitch.
    await expect(page.locator("[data-tap-readout]")).toHaveText(
      "Your answer: Opposition half, near halfway, right wing.",
    );
    await expectNoAxeViolations(page, "tap-pitch on a vertical pitch");
  });
});

test.describe("fx-pitch-answers caption (06-11)", () => {
  test("the paused predict scene names its phase, the checked answer the gap", async ({ page }) => {
    await page.goto(PREDICT);
    const root = page.locator(ROOT);
    await root.waitFor();
    const caption = root.locator("[data-tap-board] [data-caption]");
    // Event 5 is the last the learner can see: "{phase name}: {sentence}", never the hidden pass.
    await expect(caption).toHaveText(/^Progression: Eliaquim Mangala passes to Kevin De Bruyne$/);
    await expect(caption).not.toContainText("Sané");
    await page.locator("[data-answer-handle]").focus();
    await page.keyboard.press("ArrowRight");
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(root).toHaveAttribute("data-answer-state", "checked");
    // The caption now is the gap line, the same words as the feedback panel's.
    const gap = (await root.locator("[data-tap-gap]").textContent()) ?? "";
    await expect(caption).toHaveText(gap);
  });
});

/** Click a canonical-metre point of the tap-pitch board, whatever the orientation. */
async function clickAt(page: Page, x: number, y: number): Promise<void> {
  await page.locator("[data-tap-board]").scrollIntoViewIfNeeded();
  const client = await page.evaluate(
    ([px, py]) => {
      const g = document.querySelector<SVGGElement>(
        '[data-interaction="tap-pitch"] [data-canonical-root]',
      );
      const m = g?.getScreenCTM();
      if (!g || !m) return null;
      const p = new DOMPoint(px, py).matrixTransform(m);
      return { x: p.x, y: p.y };
    },
    [x, y],
  );
  if (!client) throw new Error("no canonical root");
  await page.mouse.click(client.x, client.y);
}

test.describe("tap-pitch review fixes (06 review)", () => {
  test("a click after Check answer leaves the readout and the answer alone (WR-B03)", async ({
    page,
  }) => {
    await page.goto(CENTRE);
    await page.locator("[data-answer-handle]").focus();
    await page.keyboard.press("ArrowRight");
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.locator(ROOT)).toHaveAttribute("data-answer-state", "checked");
    const readout = (await page.locator("[data-tap-readout]").textContent()) ?? "";
    const before = await driver(page);
    await clickAt(page, 20, 10);
    await expect(page.locator("[data-tap-readout]")).toHaveText(readout);
    expect(await driver(page)).toEqual(before);
  });

  test("a click in the run-off is stored on the field, rounded to 0.1 m (WR-B04)", async ({
    page,
  }) => {
    await page.goto(CENTRE);
    await clickAt(page, -2.37, 34.123);
    const tap = (await driver(page)).tap;
    expect(tap?.x).toBe(0);
    expect(tap?.y).toBe(Math.round((tap?.y ?? 0) * 10) / 10);
    expect(tap?.y ?? 0).toBeGreaterThan(33);
    expect(tap?.y ?? 0).toBeLessThan(35);
  });

  test("Escape during a drag that began unplaced goes back to not placed (WR-B05)", async ({
    page,
  }) => {
    await page.goto(CENTRE);
    await page.locator("[data-tap-board]").scrollIntoViewIfNeeded();
    const box = await page.locator("[data-answer-handle] [data-hit]").boundingBox();
    if (!box) throw new Error("no handle");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 20, { steps: 4 });
    await expect(page.locator(ROOT)).toHaveAttribute("data-answer-state", "placed");
    await page.keyboard.press("Escape");
    // Release away from the pitch, so the release is not itself a click on the pitch.
    await page.mouse.move(2, 2);
    await page.mouse.up();
    await expect(page.locator(ROOT)).toHaveAttribute("data-answer-state", "empty");
    expect((await driver(page)).tap).toBeNull();
    // Check answer on the empty board still says to pick a spot first.
    await page.getByRole("button", { name: "Check answer", exact: true }).click();
    await expect(page.locator("[data-tap-error]")).toHaveText("Pick a spot first.");
  });
});

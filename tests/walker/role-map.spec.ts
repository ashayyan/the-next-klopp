// The Role Map `/roles` (07-12, T0-04): the list at 375, the org chart at 1024 to 1440, selection by
// keyboard, the deep link, "Your target" and the lines. Fixtures build on port 4174 only (never 5173).
// Titles start "role map:" so `npm run e2e -- -g "role map"` runs them.
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations } from "./passes.ts";

const ROLES = "/roles";
const NOW = "2026-12-10T06:00:00.000Z";
const CARD = "[data-role-card]";
const NODE = "[data-role-node]";

test.use({ timezoneId: "Asia/Riyadh" });

/** Open the app with the clock fixed (and a synthetic profile when asked), then go to `path`. */
async function open(page: Page, path = ROLES, profile?: string): Promise<void> {
  const seed = profile ? `tnk-profile=${profile}&` : "";
  await page.goto(`/?${seed}tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await page.goto(path);
  await expect(page.locator("h1")).toHaveText("Role Map");
  await expect(page.locator("[data-roles-loading]")).toHaveCount(0);
}

test.describe("role map: list at 375", () => {
  test.use({ viewport: { width: 375, height: 812 } });

  test("role map: the list opens the Sporting Director first, shows five senior sections and a working source chip, and one card at a time", async ({
    page,
  }) => {
    await open(page);
    await expect(page.locator(NODE)).toHaveCount(0);
    await expect(page.locator("[data-role-row]")).toHaveCount(15);
    const card = page.locator(CARD);
    await expect(card).toHaveCount(1);
    await expect(card).toHaveAttribute("data-role-card", "sporting-director");
    await expect(card.locator("h2")).toContainText("Sporting Director");
    for (const section of [
      "Purpose",
      "Responsibilities",
      "Reports to",
      "Who reports to them",
      "Decisions they own",
    ]) {
      await expect(card.locator("h3", { hasText: new RegExp(`^${section}$`) })).toBeVisible();
    }
    const chip = card.locator("[data-source-chip]").first();
    await expect(chip).toBeVisible();
    await chip.click();
    const popover = page.getByRole("dialog");
    await expect(popover).toBeVisible();
    await expect(popover.locator("h2, h3, [data-popover-title]").first()).not.toBeEmpty();
    await page.keyboard.press("Escape");

    // One open at a time: a short card replaces the open one and says its lessons are coming.
    await page.locator('[data-role-trigger="loan-manager"]').click();
    await expect(page.locator('[data-role-card="sporting-director"]')).toHaveCount(0);
    await expect(page.locator(CARD)).toHaveCount(1);
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "loan-manager");
    await expect(page.locator(CARD)).toContainText("Lessons for this role are coming.");
    await expect(page.locator('[data-role-trigger="loan-manager"]')).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    await expect(page.locator('[data-role-trigger="sporting-director"]')).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expectNoAxeViolations(page, "role map: list at 375 with a short card");
  });

  test("role map: an open card wraps every line inside the screen", async ({ page }) => {
    await open(page, `${ROLES}?role=head-of-data-science`);
    const card = page.locator(CARD);
    await expect(card).toBeVisible();
    const box = await card.boundingBox();
    expect(box).not.toBeNull();
    if (box) expect(box.x + box.width).toBeLessThanOrEqual(375 - 16 + 1);
    const overflowing = await card.evaluate(
      (root) =>
        [...root.querySelectorAll("*")].filter((el) => el.scrollWidth > el.clientWidth + 1).length,
    );
    expect(overflowing).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      375,
    );
  });

  test("role map: pressing the open row closes its card; nothing scrolls sideways at 320", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await open(page);
    await page.locator('[data-role-trigger="sporting-director"]').click();
    await expect(page.locator(CARD)).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });

  test("role map: reduced motion opens a card with no transition", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page);
    await page.locator('[data-role-trigger="head-coach"]').click();
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "head-coach");
    const duration = await page
      .locator('[data-role-row="head-coach"] > div > div')
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration.split(",").every((d) => d.trim() === "0s")).toBe(true);
  });
});

test.describe("role map: chart", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("role map: 15 nodes in 7 columns under Owners and board, with a legend, and no primary button", async ({
    page,
  }) => {
    await open(page);
    await expect(page.locator("h1")).toHaveText("Role Map");
    await expect(page.getByText("A typical Premier League club structure.")).toBeVisible();
    await expect(page.locator(NODE)).toHaveCount(15);
    await expect(page.locator("[data-column-head]")).toHaveCount(7);
    const heads = await page.locator("[data-column-head]").allTextContents();
    expect(heads).toEqual([
      "Club leadership",
      "Coaching",
      "Analysis",
      "Data",
      "Recruitment",
      "Academy",
      "Performance",
    ]);
    const lefts = await page
      .locator(NODE)
      .evaluateAll(
        (nodes) => new Set(nodes.map((n) => Math.round(n.getBoundingClientRect().left))).size,
      );
    expect(lefts).toBe(7);
    await expect(page.locator("[data-board-bar]")).toHaveText("Owners and board");
    await expect(page.locator("[data-chart-legend]")).toContainText("Stated in a source");
    await expect(page.locator("[data-chart-legend]")).toContainText("Typical, varies by club");
    await expect(page.locator("[data-primary]")).toHaveCount(0);
    // Full cards have the 2 px ink top border; short cards do not.
    const tops = await page
      .locator(NODE)
      .evaluateAll((nodes) =>
        nodes.map((n) => [n.getAttribute("data-tier"), getComputedStyle(n).borderTopWidth]),
      );
    for (const [tier, width] of tops) expect(width).toBe(tier === "senior" ? "2px" : "1px");
    await expectNoAxeViolations(page, "role map: chart at 1440");
  });

  test("role map: stated lines are solid, typical lines are dashed, and not-stated lines are not drawn", async ({
    page,
  }) => {
    await open(page);
    const stated = page.locator('path[data-line="stated"]');
    const typical = page.locator('path[data-line="typical"]');
    await expect(stated).toHaveCount(2);
    await expect(typical).toHaveCount(5);
    for (const dash of await stated.evaluateAll((p) =>
      p.map((e) => getComputedStyle(e).strokeDasharray),
    )) {
      expect(dash).toBe("none");
    }
    for (const dash of await typical.evaluateAll((p) =>
      p.map((e) => getComputedStyle(e).strokeDasharray),
    )) {
      expect(dash).not.toBe("none");
    }
    const from = await page
      .locator("path[data-from]")
      .evaluateAll((p) => p.map((e) => e.getAttribute("data-from")));
    for (const none of ["head-of-data-science", "head-of-performance-analysis", "loan-manager"]) {
      expect(from).not.toContain(none);
    }
  });

  test("role map: Tab reaches the nodes tier by tier, column by column; Enter selects and keeps focus; the choice is announced", async ({
    page,
  }) => {
    await open(page);
    await page.getByRole("switch", { name: "List view" }).focus();
    const seen: string[] = [];
    for (let n = 0; n < 15; n += 1) {
      await page.keyboard.press("Tab");
      seen.push(
        await page.evaluate(() => document.activeElement?.getAttribute("data-role-node") ?? ""),
      );
    }
    expect(seen.every((id) => id !== "")).toBe(true);
    expect(new Set(seen).size).toBe(15);
    // The same order as the picture: tier (a jump of more than 16 px starts a new one), then column, then height.
    const boxes = await page.locator(NODE).evaluateAll((nodes) =>
      nodes.map((n) => {
        const r = n.getBoundingClientRect();
        return {
          id: n.getAttribute("data-role-node") ?? "",
          x: Math.round(r.x),
          y: Math.round(r.y),
          h: r.height,
        };
      }),
    );
    const byY = [...boxes].sort((a, b) => a.y - b.y);
    const tier = new Map<string, number>();
    let current = 0;
    let bottom = byY[0] ? byY[0].y + byY[0].h : 0;
    for (const box of byY) {
      if (box.y - bottom > 16) current += 1;
      tier.set(box.id, current);
      bottom = Math.max(bottom, box.y + box.h);
    }
    const visual = [...boxes]
      .sort((a, b) => (tier.get(a.id) ?? 0) - (tier.get(b.id) ?? 0) || a.x - b.x || a.y - b.y)
      .map((b) => b.id);
    expect(seen).toEqual(visual);

    // Enter on Head Coach shows its card, keeps focus on the node and announces the choice politely.
    await page.locator('[data-role-node="head-coach"]').focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "head-coach");
    await expect(page.locator('[data-role-node="head-coach"]')).toBeFocused();
    await expect(page.locator('[data-role-node="head-coach"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const title = (await page.locator(`${CARD} h2`).textContent()) ?? "";
    await expect(page.locator("[data-role-announce]")).toHaveText(`Showing ${title}.`);
    await expect(page.locator("[data-role-announce]")).toHaveAttribute("aria-live", "polite");
    expect(new URL(page.url()).searchParams.get("role")).toBe("head-coach");
    // Space selects too.
    await page.locator('[data-role-node="chief-scout"]').focus();
    await page.keyboard.press("Space");
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "chief-scout");
    await expect(page.locator('[data-role-node="chief-scout"]')).toBeFocused();
  });

  test("role map: ?role= opens that card and an unknown id shows the default card with a plain line", async ({
    page,
  }) => {
    await open(page, `${ROLES}?role=head-coach`);
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "head-coach");
    await expect(page.locator('[data-role-node="head-coach"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator("[data-role-status]")).toHaveText("");

    await open(page, `${ROLES}?role=nobody`);
    await expect(page.locator("[data-role-status]")).toHaveText(
      "This role isn’t on the map. Showing the Sporting Director instead.",
    );
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "sporting-director");
    await expect(page.locator("body")).not.toContainText("nobody");
  });

  test("role map: the List view switch shows the same 15 roles as a list", async ({ page }) => {
    await open(page);
    await page.getByRole("switch", { name: "List view" }).click();
    await expect(page.locator(NODE)).toHaveCount(0);
    await expect(page.locator("[data-role-row]")).toHaveCount(15);
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "sporting-director");
    await expectNoAxeViolations(page, "role map: list view at 1440");
  });

  test("role map: from 1280 px the card sits beside the chart; at 1024 it sits under it", async ({
    page,
  }) => {
    await open(page);
    const chart = await page.locator("[data-org-chart]").boundingBox();
    const slot = await page.locator("[data-role-card-slot]").boundingBox();
    expect(chart && slot && slot.x >= chart.x + chart.width - 1).toBe(true);
    expect(slot?.width).toBeCloseTo(360, 0);
    await page.setViewportSize({ width: 1024, height: 900 });
    const chart2 = await page.locator("[data-org-chart]").boundingBox();
    const slot2 = await page.locator("[data-role-card-slot]").boundingBox();
    expect(chart2 && slot2 && slot2.y >= chart2.y + chart2.height - 1).toBe(true);
    expect(slot2?.width).toBeLessThanOrEqual(720);
  });

  for (const width of [1024, 1280, 1440]) {
    test(`role map: every short title fits two lines inside its node at ${width}`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await open(page);
      const misfits = await page.locator(NODE).evaluateAll((nodes) =>
        nodes.flatMap((node) => {
          const title = node.querySelector("[data-node-title]");
          if (!title) return [node.getAttribute("data-role-node")];
          const lines = Math.round(
            title.getBoundingClientRect().height / parseFloat(getComputedStyle(title).lineHeight),
          );
          const clipped =
            title.scrollHeight > title.clientHeight + 1 ||
            title.scrollWidth > title.clientWidth + 1;
          const outside =
            title.getBoundingClientRect().bottom > node.getBoundingClientRect().bottom + 0.5;
          return lines > 2 || clipped || outside ? [node.getAttribute("data-role-node")] : [];
        }),
      );
      expect(misfits).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    });
  }
});

test.describe("role map: your target", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("role map: with a target role its node shows Your target and its card opens first", async ({
    page,
  }) => {
    await open(page, ROLES, "goals-set");
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "head-of-recruitment");
    const badges = page.getByText("Your target", { exact: true });
    await expect(badges).toHaveCount(2); // the node, and the card
    await expect(page.locator('[data-role-node="head-of-recruitment"]')).toContainText(
      "Your target",
    );
    await expect(page.locator('[data-role-node="sporting-director"]')).not.toContainText(
      "Your target",
    );
    await expectNoAxeViolations(page, "role map: chart with a target at 1440");
  });

  test("role map: with no target no node shows Your target and the Sporting Director opens", async ({
    page,
  }) => {
    await open(page);
    await expect(page.getByText("Your target", { exact: true })).toHaveCount(0);
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "sporting-director");
  });

  test("role map: the target shows on its list row at 375", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await open(page, ROLES, "goals-set");
    await expect(page.locator('[data-role-trigger="head-of-recruitment"]')).toContainText(
      "Your target",
    );
    await expect(page.locator(CARD)).toHaveAttribute("data-role-card", "head-of-recruitment");
  });
});

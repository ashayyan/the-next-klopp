// The goals page `/goals` (07-14, T0-03): choosing a target role saves it on this computer and the Role
// Map marks it; the why and the study plan save and keep their limits; the PFSA answer is edited here.
// Fixtures build on port 4174 only (never 5173). Titles start "goals:" so `npm run e2e -- -g "goals"`
// runs them.
import { expect, type Page, test } from "@playwright/test";
import { expectNoAxeViolations } from "./passes.ts";

const GOALS = "/goals";
const NOW = "2026-12-10T06:00:00.000Z";
const SAVED = "Saved on this computer.";

test.use({ timezoneId: "Asia/Riyadh" });

/** Open the app with the clock fixed (and a synthetic profile when asked), then go to `path`. */
async function open(page: Page, path = GOALS, profile?: string): Promise<void> {
  const seed = profile ? `tnk-profile=${profile}&` : "";
  await page.goto(`/?${seed}tnk-now=${NOW}`);
  await page.waitForFunction(() => document.documentElement.dataset.walkerReady === "true");
  await page.goto(path);
  await expect(page.locator("h1")).toHaveText("Your goals");
  await expect(page.locator("[data-goals-loading]")).toHaveCount(0);
}

/** The popup that just opened: the one before it may still be fading out. */
const popup = (page: Page) => page.getByRole("listbox").last();

/** Choose an option of a Select by its visible label. */
async function choose(page: Page, select: string, option: string | RegExp): Promise<void> {
  await page.getByRole("combobox", { name: select, exact: true }).click();
  await popup(page).getByRole("option", { name: option }).click();
  // The popup has finished closing once focus is back on its trigger; opening the next one earlier races the exit.
  const trigger = page.getByRole("combobox", { name: select, exact: true });
  await expect(trigger).toHaveAttribute("aria-expanded", "false");
  await expect(trigger).toBeFocused();
}

test.describe("goals: target role", () => {
  test("goals: an empty page says nothing is required, offers no primary button and is axe clean", async ({
    page,
  }) => {
    await open(page);
    await expect(
      page.getByText("Nothing here is required. Fill in what helps, and change it any time."),
    ).toBeVisible();
    await expect(page.locator("[data-primary]")).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Target role", exact: true })).toHaveText(
      "Not chosen yet",
    );
    await expect(page.getByRole("combobox", { name: "Second role (optional)" })).toHaveText("None");
    await expectNoAxeViolations(page, "/goals empty");
  });

  test("goals: choosing a target role saves it, toasts once, and the Role Map marks it", async ({
    page,
  }) => {
    await open(page);
    await choose(page, "Target role", "Head of Recruitment / Head of Scouting");
    await expect(page.getByText(SAVED)).toBeVisible();
    await expect(page.getByText(SAVED)).toHaveCount(1);

    // A second change in the same visit shows no second toast.
    await choose(page, "Second role (optional)", "Sporting Director");
    await expect(page.getByRole("combobox", { name: "Second role (optional)" })).toContainText(
      "Sporting Director",
    );
    await expect(page.getByText(SAVED)).toHaveCount(1);

    // The second list never offers the target role.
    await page.getByRole("combobox", { name: "Second role (optional)" }).click();
    await expect(popup(page).getByRole("option", { name: "Sporting Director" })).toBeVisible();
    await expect(
      popup(page).getByRole("option", { name: "Head of Recruitment / Head of Scouting" }),
    ).toHaveCount(0);
    await page.keyboard.press("Escape");

    await expect(page.locator("[data-primary]")).toHaveCount(0);
    await expectNoAxeViolations(page, "/goals with roles");

    // The Role Map marks the target and opens its card first.
    await page.getByRole("link", { name: "Open the Role Map" }).click();
    await expect(page.locator("h1")).toHaveText("Role Map");
    await expect(page.getByText("Your target", { exact: true }).first()).toBeVisible();
    await expect(page.locator("[data-role-card]")).toHaveAttribute(
      "data-role-card",
      "head-of-recruitment",
    );
  });

  test("goals: the choice survives a reload", async ({ page }) => {
    await open(page);
    await choose(page, "Target role", "Head of Recruitment / Head of Scouting");
    await expect(page.getByText(SAVED)).toBeVisible();
    await page.reload();
    await expect(page.locator("[data-goals-loading]")).toHaveCount(0);
    await expect(page.getByRole("combobox", { name: "Target role", exact: true })).toHaveText(
      "Head of Recruitment / Head of Scouting",
    );
  });
});

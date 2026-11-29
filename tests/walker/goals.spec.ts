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

/** The stored `goals` settings value in IndexedDB `tnk`, or null while it is absent. */
function storedGoals(page: Page): Promise<Record<string, unknown> | null> {
  return page.evaluate(
    () =>
      new Promise<Record<string, unknown> | null>((resolve) => {
        const open = indexedDB.open("tnk");
        open.onerror = () => resolve(null);
        open.onsuccess = () => {
          const db = open.result;
          if (!db.objectStoreNames.contains("settings")) {
            db.close();
            resolve(null);
            return;
          }
          const get = db.transaction("settings", "readonly").objectStore("settings").get("goals");
          get.onsuccess = () => {
            db.close();
            resolve((get.result?.value as Record<string, unknown> | undefined) ?? null);
          };
          get.onerror = () => {
            db.close();
            resolve(null);
          };
        };
      }),
  );
}

test.describe("goals: why and the study plan", () => {
  test("goals: why stops at 280, counts from 240, saves on blur and an empty field is absent", async ({
    page,
  }) => {
    await open(page);
    const why = page.getByRole("textbox", { name: "Why this matters to me" });
    const counter = page.locator("[data-goals-counter]");
    await why.pressSequentially("x".repeat(239));
    await expect(counter).toHaveText("");
    await why.pressSequentially("x");
    await expect(counter).toHaveText("40 characters left");
    await why.pressSequentially("x".repeat(41));
    await expect(why).toHaveValue("x".repeat(280));
    await expect(counter).toHaveText("0 characters left");

    await page.keyboard.press("Tab");
    await expect(page.getByText(SAVED)).toBeVisible();
    await expect.poll(async () => (await storedGoals(page))?.why).toBe("x".repeat(280));

    await why.fill("");
    await why.blur();
    await expect
      .poll(
        async () =>
          (await storedGoals(page)) !== null && !("why" in ((await storedGoals(page)) ?? {})),
      )
      .toBe(true);
    await expect(counter).toHaveText("");
  });

  test("goals: a text change saves after a pause without leaving the field", async ({ page }) => {
    await open(page);
    const why = page.getByRole("textbox", { name: "Why this matters to me" });
    await why.pressSequentially("To work in a recruitment department");
    await expect(why).toBeFocused();
    await expect(page.getByText(SAVED)).toBeVisible();
    await expect
      .poll(async () => (await storedGoals(page))?.why)
      .toBe("To work in a recruitment department");
  });

  test("goals: the plan stops at 60 characters, needs both fields for the preview and survives a reload", async ({
    page,
  }) => {
    await open(page);
    const when = page.getByRole("textbox", { name: "When or where" });
    const preview = page.locator("[data-plan-preview]");
    // No hint text inside the field.
    expect(await when.getAttribute("placeholder")).toBeNull();
    await expect(page.getByText("A study plan (optional)")).toBeVisible();

    await when.pressSequentially("y".repeat(61));
    await expect(when).toHaveValue("y".repeat(60));
    await when.fill("After dinner");
    await expect(preview).toHaveCount(0);

    await choose(page, "I will", "open a short session");
    await expect(preview).toHaveText("When After dinner, I will open a short session.");
    await expect
      .poll(async () => (await storedGoals(page))?.plan)
      .toEqual({
        when: "After dinner",
        action: "open-short-session",
      });

    await page.reload();
    await expect(page.locator("[data-goals-loading]")).toHaveCount(0);
    await expect(page.getByRole("textbox", { name: "When or where" })).toHaveValue("After dinner");
    await expect(page.getByRole("combobox", { name: "I will", exact: true })).toHaveText(
      "open a short session",
    );
    await expect(page.locator("[data-plan-preview]")).toHaveText(
      "When After dinner, I will open a short session.",
    );
    await expect(
      page.getByText(
        "Plans in this form help many people follow through. Studies with ADHD are few.",
      ),
    ).toBeVisible();
    await expect(page.locator("[data-goals-section=plan] [data-source-chip]")).toHaveCount(2);
  });

  test("goals: with one plan field set no preview shows", async ({ page }) => {
    await open(page);
    await choose(page, "I will", "do today’s reviews");
    await expect(page.locator("[data-plan-preview]")).toHaveCount(0);
  });
});

test.describe("goals: layout", () => {
  test("goals: the plan fields stack below 768 and nothing scrolls sideways at 320", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await open(page);
    const when = await page.getByRole("textbox", { name: "When or where" }).boundingBox();
    const will = await page.getByRole("combobox", { name: "I will", exact: true }).boundingBox();
    expect(when && will && will.y > when.y + when.height - 1).toBe(true);

    await page.setViewportSize({ width: 320, height: 800 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    await page.setViewportSize({ width: 1024, height: 800 });
    const wide = await page.getByRole("textbox", { name: "When or where" }).boundingBox();
    const wideWill = await page
      .getByRole("combobox", { name: "I will", exact: true })
      .boundingBox();
    expect(
      wide && wideWill && Math.abs(wide.y + wide.height - (wideWill.y + wideWill.height)) < 2,
    ).toBe(true);
  });
});

// The Watch Gym player (08-08, UI-SPEC "Watch Gym player", E11, E12): open a mission, read its one
// question before play, play only its window, answer on the pitch panel, check, see the reveal. Runs
// on the fixtures build on port 4174 only (never 5173), against the fx-wg-tap fixture mission
// (window 8.5-18.97 s of the published Sané scene, tap-point answer at 99.5, 24.84, tolerance 4 m).
import { expect, test } from "@playwright/test";

const TAP = "/watch-gym/fx-wg-tap";
const CREDIT = "Data: Wyscout open data (Pappalardo et al. 2019), CC BY 4.0.";
const READOUT = '[data-clip-stage="ready"] output';

test.describe("Watch Gym player", () => {
  test("opens a mission with its scoreline, question and credit, and plays only the window", async ({
    page,
  }) => {
    await page.goto(TAP);
    const h1 = page.locator("h1");
    await expect(h1).toHaveText("Manchester City 5–0 Liverpool");
    await expect(h1).toBeFocused();
    await expect(page).toHaveTitle("Manchester City 5–0 Liverpool – The Next Klopp");
    await expect(page.locator("[data-clip-context]")).toHaveText(
      "Premier League 2017/18, 9 September 2017. Reconstruction from Wyscout event data.",
    );
    await expect(page.locator("[data-mission-question]")).toHaveText(
      "Where is Sané when he takes the shot?",
    );
    await expect(page.getByText("While it plays, watch:")).toBeVisible();
    await expect(page.locator("[data-clip-credit]")).toHaveText(CREDIT);

    // Nothing plays before Play: the readout rests on the window start.
    const readout = page.locator(READOUT);
    await expect(readout).toHaveText("8.5 s / 19.0 s");
    await page.waitForTimeout(400);
    await expect(readout).toHaveText("8.5 s / 19.0 s");

    await page.getByRole("button", { name: "Play sequence" }).click();
    await expect(readout).not.toHaveText("8.5 s / 19.0 s");
    await expect(readout).toHaveText("19.0 s / 19.0 s", { timeout: 20_000 });
    await expect(page.getByRole("button", { name: "Replay sequence" })).toBeVisible();
  });
});

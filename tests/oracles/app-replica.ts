// Oracle for `app-replica`: operates the one live control of the practice copy. `tap-short-session`:
// press the quiet "Short session, about 4 min" button (pointer: click; keyboard: Tab to it, Enter),
// and the copy swaps to the short-session start screen. `open-confusion`: press the real "I'm
// confused here" control and the practice popover opens. `none` has nothing to do. assertDone checks
// the swapped copy or the open popover with the not-saved line, and that no `[data-primary]` sits in
// the copy (the screen keeps one accent fill).
import { expect, type Page } from "@playwright/test";
import type { AppReplicaProps } from "../../src/interactions/schemas.ts";
import { type KeyboardDriver, type PointerDriver, press } from "../walker/drivers.ts";

const SLOT = '[data-interaction="app-replica"]';
const NOT_SAVED = "Practice copy: this note is not saved.";

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: AppReplicaProps,
): Promise<void> {
  if (props.task === "none") return;
  const reader = d.kind === "pointer" ? d.page : d.read;
  const root = reader.locator(`${SLOT} [data-app-replica]`);
  await root.waitFor();
  const control =
    props.task === "tap-short-session"
      ? root.locator("[data-replica-session]")
      : root.getByRole("button", { name: "I'm confused here", exact: true });
  if (d.kind === "pointer") {
    await press(d, control);
    return;
  }
  await d.tabTo(control);
  await d.press("Enter");
}

export async function assertDone(page: Page, props: AppReplicaProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-app-replica]`);
  await expect(root, "app-replica: the live control was used").toHaveAttribute("data-done", "true");
  await expect(
    root.locator("[data-primary]"),
    "app-replica: a practice copy has no primary button",
  ).toHaveCount(0);
  if (props.task === "tap-short-session") {
    await expect(
      root.locator('[data-replica="short-session"]'),
      "app-replica: the copy swapped to the short-session start screen",
    ).toBeVisible();
  }
  if (props.task === "open-confusion") {
    await expect(
      page.getByText(NOT_SAVED, { exact: true }),
      "app-replica: the practice popover says the note is not saved",
    ).toBeVisible();
  }
}

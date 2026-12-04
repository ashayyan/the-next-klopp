// Oracle for `order-sequence`: puts the items in the right order and checks it. Pointer: one real
// drag of the first misplaced item's handle onto its target row with the mouse, then the Move
// buttons for the rest, then "Check order". Keyboard: Tab to each Move up button and Enter (selection
// sort from the top, so each next button is later in the tab order), then Tab to "Check order" and
// Enter. assertDone reads `data-done` and the marks.
import { expect, type Locator, type Page } from "@playwright/test";
import type { OrderSequenceProps } from "../../src/interactions/schemas.ts";
import { type KeyboardDriver, type PointerDriver, press, touchPath } from "../walker/drivers.ts";

const SLOT = '[data-interaction="order-sequence"]';
const CHECK = "Check order";

type Reader = Pick<Page, "locator">;

/** The item ids in the order the rows are shown now. */
async function currentOrder(r: Reader): Promise<string[]> {
  const rows = r.locator(`${SLOT} [data-order-item]`);
  // The lazy chunk may still be loading.
  await rows.first().waitFor();
  const ids = await rows.evaluateAll((els) =>
    els.map((el) => el.getAttribute("data-order-item") ?? ""),
  );
  return ids;
}

function labelOf(props: OrderSequenceProps, id: string): string {
  const item = props.items.find((i) => i.id === id);
  if (!item) throw new Error(`order-sequence: no item “${id}”`);
  return item.label;
}

function upButton(r: Reader, props: OrderSequenceProps, id: string): Locator {
  return r.locator(`${SLOT} [aria-label="Move “${labelOf(props, id)}” up"]`);
}

/** First row index whose item is not the one `correctOrder` wants there, with that item's index. */
function firstMisplaced(order: readonly string[], correct: readonly string[]) {
  const at = order.findIndex((id, i) => id !== correct[i]);
  if (at < 0) return null;
  const want = correct[at] ?? "";
  return { at, want, from: order.indexOf(want) };
}

async function dragOnce(d: PointerDriver, props: OrderSequenceProps): Promise<void> {
  const page = d.page;
  const order = await currentOrder(page);
  const gap = firstMisplaced(order, props.correctOrder);
  if (!gap) return;
  // A finger moves the item one row up: on a short landscape screen the target row of a long move
  // can lie off screen, and a finger cannot scroll while it holds a drag. The Move buttons finish.
  const toAt = d.touch ? gap.from - 1 : gap.at;
  const handle = page.locator(`${SLOT} [data-order-handle="${gap.want}"]`);
  const target = page.locator(`${SLOT} [data-order-item="${order[toAt]}"]`);
  await handle.scrollIntoViewIfNeeded();
  const from = await handle.boundingBox();
  const to = await target.boundingBox();
  if (!from || !to) throw new Error("order-sequence: no box for the handle or the target row");
  const start = { x: from.x + from.width / 2, y: from.y + from.height / 2 };
  const end = { x: to.x + to.width / 2, y: to.y + to.height / 2 };
  if (d.touch) {
    // A finger holds the handle before it moves (the touch sensor waits for a long press, so a
    // swipe over the list still scrolls), then travels to the middle of the target row.
    await touchPath(page, [start, { x: start.x, y: start.y - 6 }, end], 12, 300);
  } else {
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    // Small first steps start the drag, then travel to the middle of the target row.
    await page.mouse.move(start.x, start.y - 6, { steps: 3 });
    await page.mouse.move(end.x, end.y, { steps: 12 });
    await page.mouse.up();
  }
  await expect
    .poll(async () => (await currentOrder(page))[toAt], {
      message: "order-sequence: the dragged item moved to its target row",
    })
    .toBe(gap.want);
  // The drop animation keeps a copy of the row for a moment; wait until only the real rows remain.
  await expect(
    page.locator(`${SLOT} [data-order-item]`),
    "order-sequence: the drop settled",
  ).toHaveCount(props.items.length);
}

export async function complete(
  d: PointerDriver | KeyboardDriver,
  props: OrderSequenceProps,
): Promise<void> {
  if (d.kind === "pointer") {
    const page = d.page;
    await dragOnce(d, props);
    // The rest with the Move buttons: selection sort from the top.
    for (let guard = 0; guard < 20; guard += 1) {
      const order = await currentOrder(page);
      const gap = firstMisplaced(order, props.correctOrder);
      if (!gap) break;
      await press(d, upButton(page, props, gap.want));
      await expect
        .poll(async () => (await currentOrder(page)).indexOf(gap.want), {
          message: "order-sequence: Move up moved the item",
        })
        .toBe(gap.from - 1);
    }
    await press(d, page.locator(SLOT).getByRole("button", { name: CHECK, exact: true }));
    return;
  }
  for (let at = 0; at < props.correctOrder.length; at += 1) {
    const want = props.correctOrder[at] ?? "";
    const from = (await currentOrder(d.read)).indexOf(want);
    if (from <= at) continue;
    const button = upButton(d.read, props, want);
    await d.tabTo(button);
    for (let i = from; i > at; i -= 1) {
      await d.press("Enter");
      // Focus follows the item, so the next Enter moves it one place further.
      await expect
        .poll(async () => (await currentOrder(d.read)).indexOf(want), {
          message: "order-sequence: Enter on Move up moved the item",
        })
        .toBe(i - 1);
      await expect(button, "order-sequence: focus stays on the Move up button").toBeFocused();
    }
  }
  expect(await currentOrder(d.read), "order-sequence: the order before checking").toEqual(
    props.correctOrder,
  );
  await d.tabTo(d.read.getByRole("button", { name: CHECK, exact: true }));
  await d.press("Enter");
}

export async function assertDone(page: Page, props: OrderSequenceProps): Promise<void> {
  const root = page.locator(`${SLOT} [data-order-sequence]`);
  await expect(root, "order-sequence: done").toHaveAttribute("data-done", "true");
  await expect(
    root.getByRole("button", { name: CHECK, exact: true }),
    "order-sequence: Check order removed",
  ).toHaveCount(0);
  await expect(root.locator("[data-order-handle]"), "order-sequence: handles removed").toHaveCount(
    0,
  );
  await expect(root.locator("[data-move]"), "order-sequence: move buttons removed").toHaveCount(0);
  await expect(
    root.locator('[data-order-mark="right"]'),
    "order-sequence: every item is marked Right place",
  ).toHaveCount(props.items.length);
  await expect(root.locator("[data-interaction-readout]"), "order-sequence: readout").toHaveText(
    `${props.items.length} of ${props.items.length} in the right place.`,
  );
}

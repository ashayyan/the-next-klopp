// @vitest-environment node
// order-sequence (05-UI-SPEC "order-sequence"). The repo has no DOM test environment, so the rules
// are pure functions tested here and each state is checked through its static HTML; the real drag,
// the Move buttons with the keyboard, focus following the item and the live readout are driven in a
// browser by the walker through tests/oracles/order-sequence.ts.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { orderSequenceProps } from "../schemas.ts";
import {
  CHECK_ORDER,
  checkAnnouncement,
  checkRows,
  type MoveDirection,
  moveAnnouncement,
  moveLabel,
  moveOne,
  OrderSequenceView,
  type OrderSequenceViewProps,
  reorder,
  rightCount,
  shouldBe,
  startOrder,
} from "./OrderSequence.tsx";
import { seededOrder } from "./shuffle.ts";

const items = [
  { id: "a", label: "Mangala passes to Danilo" },
  { id: "b", label: "Danilo passes back to Mangala" },
  { id: "c", label: "Mangala passes to Stones" },
  { id: "d", label: "Stones passes to Walker" },
];
const correctOrder = ["a", "b", "c", "d"];
const props = { prompt: "Put the actions in order.", items, correctOrder };

const noop = () => {};
const view = (over: Partial<OrderSequenceViewProps> = {}) =>
  renderToStaticMarkup(
    <OrderSequenceView
      prompt={props.prompt}
      items={items}
      order={["c", "a", "d", "b"]}
      correctOrder={correctOrder}
      checks={null}
      drag={false}
      onMove={noop}
      onCheck={noop}
      message=""
      {...over}
    />,
  );
const text = (html: string) => html.replace(/<[^>]+>/g, "");
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("seeded start order", () => {
  it("is stable for one seed", () => {
    const a = seededOrder(["a", "b", "c", "d"], correctOrder, "touch-the-order");
    const b = seededOrder(["a", "b", "c", "d"], correctOrder, "touch-the-order");
    expect(a).toEqual(b);
  });

  it("holds the same items", () => {
    expect([...seededOrder(["a", "b", "c", "d"], correctOrder, "x")].sort()).toEqual(correctOrder);
  });

  it("is never already correct, for many seeds and sizes", () => {
    for (let n = 3; n <= 6; n += 1) {
      const ids = Array.from({ length: n }, (_, i) => `item-${i}`);
      for (let seed = 0; seed < 200; seed += 1) {
        expect(seededOrder(ids, ids, `step-${seed}`)).not.toEqual(ids);
      }
    }
  });

  it("starts the props' items in a wrong order", () => {
    expect(startOrder(orderSequenceProps.parse(props), "touch-the-order")).not.toEqual(
      correctOrder,
    );
  });
});

describe("moving", () => {
  it("moves one place up or down", () => {
    expect(moveOne(["a", "b", "c"], "b", "up")).toEqual(["b", "a", "c"]);
    expect(moveOne(["a", "b", "c"], "b", "down")).toEqual(["a", "c", "b"]);
  });

  it("does nothing at the ends", () => {
    expect(moveOne(["a", "b", "c"], "a", "up")).toBeNull();
    expect(moveOne(["a", "b", "c"], "c", "down")).toBeNull();
    expect(moveOne(["a", "b", "c"], "zzz", "down")).toBeNull();
  });

  it("reorders for a drag from one index to another", () => {
    expect(reorder(["a", "b", "c", "d"], 3, 0)).toEqual(["d", "a", "b", "c"]);
    expect(reorder(["a", "b", "c", "d"], 0, 2)).toEqual(["b", "c", "a", "d"]);
  });

  it("announces the move with the UI-SPEC sentence", () => {
    expect(moveAnnouncement("Stones passes to Walker", 2, 4)).toBe(
      "Stones passes to Walker moved to position 2 of 4.",
    );
  });

  it("names the buttons Move “{item}” up and down", () => {
    expect(moveLabel("Walker", "up" satisfies MoveDirection)).toBe("Move “Walker” up");
    expect(moveLabel("Walker", "down")).toBe("Move “Walker” down");
  });
});

describe("checking", () => {
  it("marks each row right or with the place it belongs in", () => {
    expect(checkRows(["c", "b", "a", "d"], correctOrder)).toEqual([
      { id: "c", right: false, shouldBe: 3 },
      { id: "b", right: true, shouldBe: 2 },
      { id: "a", right: false, shouldBe: 1 },
      { id: "d", right: true, shouldBe: 4 },
    ]);
    expect(rightCount(["c", "b", "a", "d"], correctOrder)).toBe(2);
    expect(shouldBe(3)).toBe("Should be 3");
  });

  it("announces how many are in the right place", () => {
    expect(checkAnnouncement(2, 4)).toBe("2 of 4 in the right place.");
  });
});

describe("rows in static HTML", () => {
  it("lists the items in the current order, each with Move up and Move down", () => {
    const html = view();
    const labels = [...html.matchAll(/data-order-item="([a-z])"/g)].map((m) => m[1]);
    expect(labels).toEqual(["c", "a", "d", "b"]);
    expect(count(html, 'aria-label="Move “')).toBe(8);
    expect(html).toContain('aria-label="Move “Mangala passes to Stones” up"');
    expect(html).toContain('aria-label="Move “Mangala passes to Stones” down"');
  });

  it("disables Move up on the first row and Move down on the last, and keeps both focusable", () => {
    const html = view();
    const first = html.match(/<li[^>]*data-order-item="c"[\s\S]*?<\/li>/)?.[0] ?? "";
    const last = html.match(/<li[^>]*data-order-item="b"[\s\S]*?<\/li>/)?.[0] ?? "";
    const upOfFirst = first.match(/<button[^>]*data-move="c:up"[^>]*>/)?.[0] ?? "";
    const downOfFirst = first.match(/<button[^>]*data-move="c:down"[^>]*>/)?.[0] ?? "";
    const downOfLast = last.match(/<button[^>]*data-move="b:down"[^>]*>/)?.[0] ?? "";
    expect(upOfFirst).toContain('aria-disabled="true"');
    expect(downOfFirst).toContain('aria-disabled="false"');
    expect(downOfLast).toContain('aria-disabled="true"');
    expect(upOfFirst).not.toMatch(/\sdisabled=""/);
  });

  it("shows no drag handle in the text version", () => {
    expect(view({ drag: false })).not.toContain("data-order-handle");
  });

  it("shows Check order before checking and no marks", () => {
    const html = view();
    expect(text(html)).toContain(CHECK_ORDER);
    expect(html).not.toContain("data-order-mark");
    expect(html).not.toContain("data-done");
  });

  it("after a wrong check: marks, no buttons, The right order list, Check order gone", () => {
    const order = ["c", "b", "a", "d"];
    const html = view({ order, checks: checkRows(order, correctOrder), done: true });
    expect(count(html, 'data-order-mark="right"')).toBe(2);
    expect(count(html, 'data-order-mark="wrong"')).toBe(2);
    expect(text(html)).toContain("Right place");
    expect(text(html)).toContain("Should be 3");
    expect(text(html)).toContain("Should be 1");
    expect(html).not.toContain("data-move");
    expect(text(html)).not.toContain(CHECK_ORDER);
    expect(text(html)).toContain("The right order");
    expect(html).toContain('data-done="true"');
    const panel = html.match(/data-order-correct[\s\S]*$/)?.[0] ?? "";
    const listed = [...panel.matchAll(/<li>([^<]*)<\/li>/g)].map((m) => m[1]);
    expect(listed).toEqual(items.map((i) => i.label));
  });

  it("after a right check: marks only, no The right order list", () => {
    const html = view({
      order: correctOrder,
      checks: checkRows(correctOrder, correctOrder),
      done: true,
    });
    expect(count(html, 'data-order-mark="right"')).toBe(4);
    expect(text(html)).not.toContain("The right order");
  });

  it("puts the readout in one polite live region", () => {
    const html = view({ message: "x moved to position 1 of 4." });
    expect(count(html, 'aria-live="polite"')).toBe(1);
    expect(html).toContain("x moved to position 1 of 4.");
  });
});

describe("props schema", () => {
  it("takes 3 to 8 items with a correct order that lists each once", () => {
    const many = (n: number) =>
      Array.from({ length: n }, (_, i) => ({ id: `s${i}`, label: `Stage ${i}` }));
    const ids = (n: number) => many(n).map((item) => item.id);
    expect(
      orderSequenceProps.safeParse({ prompt: "p", items: many(8), correctOrder: ids(8) }).success,
    ).toBe(true);
    expect(
      orderSequenceProps.safeParse({ prompt: "p", items: many(9), correctOrder: ids(9) }).success,
    ).toBe(false);
    expect(orderSequenceProps.safeParse(props).success).toBe(true);
    expect(
      orderSequenceProps.safeParse({ ...props, items: items.slice(0, 2), correctOrder: ["a", "b"] })
        .success,
    ).toBe(false);
    expect(
      orderSequenceProps.safeParse({ ...props, correctOrder: ["a", "b", "c", "c"] }).success,
    ).toBe(false);
    expect(
      orderSequenceProps.safeParse({ ...props, correctOrder: ["a", "b", "c", "x"] }).success,
    ).toBe(false);
  });
});

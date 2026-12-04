// `order-sequence` (05-UI-SPEC "order-sequence"): a prompt and 3-8 items in a seeded start order that
// is never already right. Each row has a pointer-only drag handle (main version, `aria-hidden`),
// the item text and Move up / Move down buttons, which are the keyboard and screen-reader path.
// "Check order" marks each row "Right place" or "Should be {k}", lists "The right order" when any
// row is wrong, removes the handles and buttons and calls onDone, so the step CTA appears.
// The reorder slide is dnd-kit's transform animation over --duration-ui; it is switched off under
// reduced motion and in the text version (the same list with `drag` off). @dnd-kit/react is used
// here and nowhere else (CLAUDE.md: sortable lists only).
import { Accessibility } from "@dnd-kit/dom";
import { DragDropProvider, PointerSensor } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { type Ref, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Button } from "../../ui/Button.tsx";
import { CheckIcon, ChevronIcon, CrossIcon } from "../../ui/icons/index.tsx";
import { durationMs, easing } from "../../ui/motion.ts";
import { Surface } from "../../ui/Surface.tsx";
import type { OrderItem, OrderSequenceProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { seededOrder } from "./shuffle.ts";

export const CHECK_ORDER = "Check order";
export const RIGHT_PLACE = "Right place";
export const RIGHT_ORDER_HEADING = "The right order";

export type MoveDirection = "up" | "down";

// ---------------------------------------------------------------- pure rules

/** Accessible name of a Move button: Move “{item}” up / down. */
export function moveLabel(label: string, direction: MoveDirection): string {
  return `Move “${label}” ${direction}`;
}

/** The readout after a move: "{item} moved to position {k} of {n}." */
export function moveAnnouncement(label: string, position: number, total: number): string {
  return `${label} moved to position ${position} of ${total}.`;
}

/** The readout after checking: "{r} of {n} in the right place." */
export function checkAnnouncement(right: number, total: number): string {
  return `${right} of ${total} in the right place.`;
}

/** Marker text of a wrong row. */
export function shouldBe(position: number): string {
  return `Should be ${position}`;
}

/** Moves the item at `from` to index `to`; the rest keep their order. */
export function reorder(order: readonly string[], from: number, to: number): string[] {
  const out = [...order];
  const [moved] = out.splice(from, 1);
  if (moved === undefined) return out;
  out.splice(to, 0, moved);
  return out;
}

/** The order after moving `id` one place, or null at the end of the list (the button is disabled). */
export function moveOne(
  order: readonly string[],
  id: string,
  direction: MoveDirection,
): string[] | null {
  const from = order.indexOf(id);
  if (from < 0) return null;
  const to = direction === "up" ? from - 1 : from + 1;
  if (to < 0 || to >= order.length) return null;
  return reorder(order, from, to);
}

export interface RowCheck {
  id: string;
  right: boolean;
  /** The 1-based place the item belongs in. */
  shouldBe: number;
}

/** One entry per row of `order`: whether it sits where `correctOrder` puts it. */
export function checkRows(order: readonly string[], correctOrder: readonly string[]): RowCheck[] {
  return order.map((id, index) => ({
    id,
    right: correctOrder[index] === id,
    shouldBe: correctOrder.indexOf(id) + 1,
  }));
}

export function rightCount(order: readonly string[], correctOrder: readonly string[]): number {
  return checkRows(order, correctOrder).filter((row) => row.right).length;
}

/** The start order for a step: the seeded shuffle of the props' items. */
export function startOrder(props: OrderSequenceProps, stepId: string): string[] {
  return seededOrder(
    props.items.map((item) => item.id),
    props.correctOrder,
    stepId,
  );
}

// ---------------------------------------------------------------- view

/** The reorder slide: --duration-ui and --ease-ui, read from the tokens (dnd-kit animates through the
 *  Web Animations API, which cannot read var()). Read once, on the first drag-enabled render. */
let slide: { duration: number; easing: string } | undefined;
function slideTransition(): { duration: number; easing: string } {
  slide ??= { duration: durationMs("ui"), easing: easing("ui") };
  return slide;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
    : false;
}

interface RowProps {
  item: OrderItem;
  index: number;
  total: number;
  check: RowCheck | null;
  onMove: (id: string, direction: MoveDirection) => void;
  /** Main version, before checking: the handle and the slide. */
  drag: boolean;
}

function MoveButton({
  item,
  direction,
  disabled,
  onMove,
}: {
  item: OrderItem;
  direction: MoveDirection;
  disabled: boolean;
  onMove: RowProps["onMove"];
}) {
  const name = moveLabel(item.label, direction);
  return (
    // Disabled but still focusable, so focus that followed the item is not lost at either end.
    <Button
      variant="icon"
      aria-label={name}
      title={name}
      data-move={`${item.id}:${direction}`}
      disabled={disabled}
      focusableWhenDisabled
      onClick={() => onMove(item.id, direction)}
      className="data-disabled:cursor-not-allowed data-disabled:opacity-50"
    >
      <ChevronIcon className={direction === "up" ? "-rotate-90" : "rotate-90"} />
    </Button>
  );
}

function Marker({ check }: { check: RowCheck }) {
  return (
    <span
      data-order-mark={check.right ? "right" : "wrong"}
      className="flex items-center gap-1 text-label font-semibold"
    >
      {check.right ? <CheckIcon className="size-4" /> : <CrossIcon className="size-4" />}
      {check.right ? RIGHT_PLACE : shouldBe(check.shouldBe)}
    </span>
  );
}

interface FaceProps extends RowProps {
  liRef?: Ref<HTMLLIElement>;
  handleRef?: Ref<HTMLSpanElement>;
  dragging?: boolean;
}

/** One row: handle (main version), item text, then the Move buttons or the mark after checking. */
function RowFace({
  item,
  index,
  total,
  check,
  onMove,
  drag,
  liRef,
  handleRef,
  dragging,
}: FaceProps) {
  return (
    <li
      ref={liRef}
      data-order-item={item.id}
      data-dragging={dragging || undefined}
      className={`flex min-h-11 items-center gap-3 rounded-sm border border-control-border py-2 pr-2 pl-4 ${dragging ? "bg-surface-panel" : "bg-transparent"}`}
    >
      {drag ? (
        <span
          ref={handleRef}
          aria-hidden="true"
          data-order-handle={item.id}
          className="inline-flex size-6 shrink-0 cursor-grab touch-none items-center justify-center text-ink-muted"
        >
          <svg
            width="12"
            height="20"
            viewBox="0 0 12 20"
            fill="currentColor"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="3" cy="4" r="1.5" />
            <circle cx="9" cy="4" r="1.5" />
            <circle cx="3" cy="10" r="1.5" />
            <circle cx="9" cy="10" r="1.5" />
            <circle cx="3" cy="16" r="1.5" />
            <circle cx="9" cy="16" r="1.5" />
          </svg>
        </span>
      ) : null}
      <span className="min-w-0 flex-1 text-body text-ink">{item.label}</span>
      {check ? (
        <Marker check={check} />
      ) : (
        <span className="flex shrink-0 items-center gap-2">
          <MoveButton item={item} direction="up" disabled={index === 0} onMove={onMove} />
          <MoveButton item={item} direction="down" disabled={index === total - 1} onMove={onMove} />
        </span>
      )}
    </li>
  );
}

/** A row that can be dragged by its handle: dnd-kit's sortable on the handle only. */
function SortableRow(props: RowProps & { reduced: boolean }) {
  const { reduced, ...row } = props;
  const { ref, handleRef, isDragging } = useSortable({
    id: row.item.id,
    index: row.index,
    transition: reduced ? null : { ...slideTransition(), idle: true },
  });
  return <RowFace {...row} liRef={ref} handleRef={handleRef} dragging={isDragging} />;
}

export interface OrderSequenceViewProps {
  prompt: string;
  items: readonly OrderItem[];
  order: readonly string[];
  /** The item ids in the right order, listed under "The right order" when a row is wrong. */
  correctOrder: readonly string[];
  /** Set once checked: each row shows its mark and the move controls are gone. */
  checks: readonly RowCheck[] | null;
  /** Main version: handles and the slide. False in the text version and after checking. */
  drag: boolean;
  reduced?: boolean;
  onMove: (id: string, direction: MoveDirection) => void;
  onCheck: () => void;
  /** Polite readout of the last move or of the check. */
  message: string;
  listRef?: Ref<HTMLOListElement>;
  done?: boolean;
}

/** The task in one state; OrderSequence holds the state. */
export function OrderSequenceView({
  prompt,
  items,
  order,
  correctOrder,
  checks,
  drag,
  reduced = false,
  onMove,
  onCheck,
  message,
  listRef,
  done = false,
}: OrderSequenceViewProps) {
  const promptId = useId();
  const byId = new Map(items.map((item) => [item.id, item]));
  const wrong = checks?.some((row) => !row.right) ?? false;
  return (
    <div
      data-order-sequence=""
      data-done={done ? "true" : undefined}
      className="flex w-full max-w-180 flex-col gap-4"
    >
      <p id={promptId} className="font-semibold text-body text-ink">
        {prompt}
      </p>
      <ol
        ref={listRef}
        aria-labelledby={promptId}
        tabIndex={-1}
        data-order-list=""
        className="m-0 flex list-none flex-col gap-2 p-0 focus:outline-none"
      >
        {order.map((id, index) => {
          const item = byId.get(id);
          if (!item) return null;
          const row: RowProps = {
            item,
            index,
            total: order.length,
            check: checks?.[index] ?? null,
            onMove,
            drag,
          };
          return drag ? (
            <SortableRow key={id} {...row} reduced={reduced} />
          ) : (
            <RowFace key={id} {...row} />
          );
        })}
      </ol>
      {checks === null ? (
        <Button variant="primary" onClick={onCheck} className="self-start">
          {CHECK_ORDER}
        </Button>
      ) : null}
      {wrong ? (
        <div data-order-correct="">
          <Surface level="panel" className="rounded-md px-6 py-4">
            <h3 className="font-semibold text-body text-ink">{RIGHT_ORDER_HEADING}</h3>
            <ol className="m-0 mt-2 list-decimal pl-6 text-body">
              {correctOrder.map((id) => (
                <li key={id}>{byId.get(id)?.label ?? id}</li>
              ))}
            </ol>
          </Surface>
        </div>
      ) : null}
      <p data-interaction-readout aria-live="polite" className="sr-only">
        {message}
      </p>
    </div>
  );
}

export interface OrderSequenceScreenProps extends InteractionComponentProps<OrderSequenceProps> {
  /** Handles and the slide (main version) or neither (text version). */
  drag: boolean;
}

/** The state of the task, shared by the main version and the text version. */
export function OrderSequenceScreen({ props, stepId, onDone, drag }: OrderSequenceScreenProps) {
  const [order, setOrder] = useState(() => startOrder(props, stepId));
  const [checks, setChecks] = useState<RowCheck[] | null>(null);
  const [message, setMessage] = useState("");
  const [reduced] = useState(prefersReducedMotion);
  const listRef = useRef<HTMLOListElement>(null);
  // The button to give focus back to after a move: React moves the row's DOM node and the browser
  // drops focus from it.
  const refocus = useRef<{ id: string; direction: MoveDirection } | null>(null);
  const labelOf = (id: string) => props.items.find((item) => item.id === id)?.label ?? id;

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs after each reorder on purpose
  useLayoutEffect(() => {
    const target = refocus.current;
    if (!target) return;
    refocus.current = null;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-move="${target.id}:${target.direction}"]`)
      ?.focus({ preventScroll: true });
  }, [order]);

  useEffect(() => {
    if (checks) listRef.current?.focus({ preventScroll: true });
  }, [checks]);

  function announceMove(next: readonly string[], id: string) {
    setMessage(moveAnnouncement(labelOf(id), next.indexOf(id) + 1, next.length));
  }

  function onMove(id: string, direction: MoveDirection) {
    const next = moveOne(order, id, direction);
    if (!next) return;
    refocus.current = { id, direction };
    setOrder(next);
    announceMove(next, id);
  }

  function onCheck() {
    if (checks) return;
    setChecks(checkRows(order, props.correctOrder));
    setMessage(checkAnnouncement(rightCount(order, props.correctOrder), order.length));
    onDone();
  }

  const view = (
    <OrderSequenceView
      prompt={props.prompt}
      items={props.items}
      order={order}
      correctOrder={props.correctOrder}
      checks={checks}
      drag={drag && checks === null}
      reduced={reduced}
      onMove={onMove}
      onCheck={onCheck}
      message={message}
      listRef={listRef}
      done={checks !== null}
    />
  );
  if (!drag || checks !== null) return view;
  return (
    <DragDropProvider
      sensors={[PointerSensor]}
      // dnd-kit's own screen-reader layer would make the aria-hidden handle focusable; the Move
      // buttons are the accessible path and carry their own announcements.
      plugins={(defaults) => defaults.filter((plugin) => plugin !== Accessibility)}
      onDragEnd={(event) => {
        if (event.canceled) return;
        const { source } = event.operation;
        if (!isSortable(source)) return;
        const { initialIndex, index } = source;
        if (initialIndex === index) return;
        const id = order[initialIndex];
        if (id === undefined) return;
        const next = reorder(order, initialIndex, index);
        setOrder(next);
        announceMove(next, id);
      }}
    >
      {view}
    </DragDropProvider>
  );
}

export default function OrderSequence(props: InteractionComponentProps<OrderSequenceProps>) {
  return <OrderSequenceScreen {...props} drag />;
}

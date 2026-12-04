import { Popover as BasePopover } from "@base-ui/react/popover";
import { type ReactElement, type ReactNode, type RefObject, useReducer, useState } from "react";
import { PANEL_MOTION, Tooltip } from "./Tooltip.tsx";

export interface PopoverProps {
  /** The trigger element (a button); it receives the open state and the toggle. */
  trigger: ReactElement<Record<string, unknown>>;
  /** Wraps the trigger in a tooltip with this name (icon-only triggers). */
  tooltip?: string;
  /** Popup heading, rendered as the popover title (an h2). */
  title?: ReactNode;
  titleClassName?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Width classes for the popup; default a 20 rem card. */
  className?: string;
  /** Render the popup inside this element instead of <body> (the gallery cell). */
  portalContainer?: HTMLElement | RefObject<HTMLElement | null> | null;
  /** `false` keeps focus where it is when the popover opens (the gallery's static open state). */
  initialFocus?: boolean;
  /**
   * The popup always opens below its trigger and never flips above it (a copy that holds room for
   * it underneath, such as the app tour's practice bar).
   */
  stayBelow?: boolean;
  children: ReactNode;
}

export interface TooltipSuppression {
  suppressed: boolean;
  focusLeft: boolean;
}

export const TOOLTIP_RESTING: TooltipSuppression = { suppressed: false, focusLeft: false };

/** Suppression after a popover close: a hover clears it; keyboard focus clears it only after focus left and returned. */
export function reduceTooltipSuppression(
  state: TooltipSuppression,
  event: "close" | "pointerenter" | "blur" | "focus-visible",
): TooltipSuppression {
  if (event === "close") return { suppressed: true, focusLeft: false };
  if (event === "pointerenter") return TOOLTIP_RESTING;
  if (event === "blur") return state.suppressed ? { ...state, focusLeft: true } : state;
  return state.suppressed && state.focusLeft ? TOOLTIP_RESTING : state;
}

/** Shift along the trigger edge to stay on screen, but never flip to another side. */
const STAY_BELOW = { side: "none", align: "shift", fallbackAxisSide: "none" } as const;

/**
 * A Base UI popover with the menu's popup look: raised surface, 1 px control border, scale 0.98
 * to 1 plus fade. It scrolls inside a 60vh box, closes on Escape, and returns focus to its trigger.
 * It is portalled into <body>, which carries the direction's data attributes.
 */
export function Popover({
  trigger,
  tooltip,
  title,
  titleClassName,
  open,
  onOpenChange,
  className,
  portalContainer,
  initialFocus,
  stayBelow = false,
  children,
}: PopoverProps) {
  const [suppression, dispatchSuppression] = useReducer(reduceTooltipSuppression, TOOLTIP_RESTING);
  const handleOpenChange = (next: boolean) => {
    if (!next) dispatchSuppression("close");
    onOpenChange?.(next);
  };
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const handleTooltipOpenChange = (next: boolean, reason: string) => {
    if (!next) {
      setTooltipOpen(false);
      return;
    }
    if (!suppression.suppressed) {
      setTooltipOpen(true);
      return;
    }
    if (reason === "trigger-hover") {
      dispatchSuppression("pointerenter");
      setTooltipOpen(true);
      return;
    }
    if (reason === "trigger-focus" && suppression.focusLeft) {
      dispatchSuppression("focus-visible");
      setTooltipOpen(true);
    }
  };
  const triggerElement = (
    <BasePopover.Trigger render={trigger} onBlur={() => dispatchSuppression("blur")} />
  );
  return (
    <BasePopover.Root open={open} onOpenChange={handleOpenChange}>
      {tooltip ? (
        <Tooltip label={tooltip} open={tooltipOpen} onOpenChange={handleTooltipOpenChange}>
          {triggerElement}
        </Tooltip>
      ) : (
        triggerElement
      )}
      <BasePopover.Portal container={portalContainer ?? undefined}>
        <BasePopover.Positioner
          side="bottom"
          align="center"
          sideOffset={8}
          collisionPadding={16}
          collisionAvoidance={stayBelow ? STAY_BELOW : undefined}
        >
          <BasePopover.Popup
            initialFocus={initialFocus}
            className={`flex max-h-[60vh] max-w-[calc(100vw-32px)] flex-col gap-3 overflow-y-auto overscroll-contain rounded-lg border border-control-border bg-surface-raised p-4 font-sans text-body text-ink outline-none ${PANEL_MOTION} ${className ?? "w-80"}`}
          >
            {title ? (
              <BasePopover.Title className={titleClassName ?? "text-heading font-semibold"}>
                {title}
              </BasePopover.Title>
            ) : null}
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  );
}

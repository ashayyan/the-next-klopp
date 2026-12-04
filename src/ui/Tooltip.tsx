import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import type { ReactElement, RefObject } from "react";

export interface TooltipProps {
  /** The visible name; the same text as the trigger's aria-label. */
  label: string;
  /** The trigger element (an icon-only button). */
  children: ReactElement<Record<string, unknown>>;
  /** Controlled open state; the gallery uses it to show the tooltip open. */
  open?: boolean;
  /** Controlled-open change handler; receives Base UI's kebab-case open reason. */
  onOpenChange?: (open: boolean, reason: string) => void;
  /** Render the popup inside this element instead of <body> (the gallery cell). */
  portalContainer?: HTMLElement | RefObject<HTMLElement | null> | null;
  /** Keep the tooltip closed regardless of hover or focus (a trigger whose popover just closed). */
  disabled?: boolean;
}

/**
 * Motion of the popups that answer a selection: the tooltip, the menus and the select list. They
 * enter from 0.97 over --duration-ui (DESIGN.md §3.6: selection and tooltips), so a keyboard user's
 * arrow keys and Enter never land during the entry; a 280 ms entry let Enter pick the item after the
 * highlighted one (Phase 11 walker, tap-pitch Select).
 */
export const POPUP_MOTION =
  "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-ui) ease-(--ease-ui) data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0";

/** Motion of a panel that opens: a popover, a dialog, a toast. From 0.97 over --duration-panel. */
export const PANEL_MOTION =
  "origin-(--transform-origin) transition-[opacity,scale] duration-(--duration-panel) ease-(--ease-ui) data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0";

/**
 * A name for an icon-only button (04-UI-SPEC: tooltips name icon-only buttons only). Opens on hover
 * and on keyboard focus; the trigger keeps its own aria-label, so the tooltip is a visual echo.
 */
export function Tooltip({
  label,
  children,
  open,
  onOpenChange,
  portalContainer,
  disabled = false,
}: TooltipProps) {
  return (
    <BaseTooltip.Root
      open={open}
      disabled={disabled}
      onOpenChange={
        onOpenChange ? (next, details) => onOpenChange(next, details.reason) : undefined
      }
    >
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal container={portalContainer ?? undefined}>
        <BaseTooltip.Positioner side="bottom" sideOffset={8}>
          <BaseTooltip.Popup
            className={`rounded-sm border border-control-border bg-surface-raised px-2 py-1 text-label text-ink ${POPUP_MOTION}`}
          >
            {label}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

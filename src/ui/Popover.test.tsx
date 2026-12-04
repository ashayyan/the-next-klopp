import { describe, expect, it } from "vitest";
import { reduceTooltipSuppression, TOOLTIP_RESTING, type TooltipSuppression } from "./Popover.tsx";

const suppressed: TooltipSuppression = { suppressed: true, focusLeft: false };

describe("popover tooltip suppression", () => {
  it("closing the popover suppresses the trigger tooltip", () => {
    expect(reduceTooltipSuppression(TOOLTIP_RESTING, "close")).toEqual(suppressed);
  });

  it("the focus that returns to the trigger on close does not restore the tooltip", () => {
    const afterClose = reduceTooltipSuppression(TOOLTIP_RESTING, "close");
    expect(reduceTooltipSuppression(afterClose, "focus-visible")).toEqual(afterClose);
  });

  it("pointer hover restores the tooltip after close", () => {
    const afterClose = reduceTooltipSuppression(TOOLTIP_RESTING, "close");
    expect(reduceTooltipSuppression(afterClose, "pointerenter")).toEqual(TOOLTIP_RESTING);
  });

  it("focus-visible restores the tooltip only after focus left and returned", () => {
    const afterClose = reduceTooltipSuppression(TOOLTIP_RESTING, "close");
    const focusLeft = reduceTooltipSuppression(afterClose, "blur");
    expect(focusLeft).toEqual({ suppressed: true, focusLeft: true });
    expect(reduceTooltipSuppression(focusLeft, "focus-visible")).toEqual(TOOLTIP_RESTING);
  });

  it("blur and focus do not change an already resting tooltip", () => {
    expect(reduceTooltipSuppression(TOOLTIP_RESTING, "blur")).toEqual(TOOLTIP_RESTING);
    expect(reduceTooltipSuppression(TOOLTIP_RESTING, "focus-visible")).toEqual(TOOLTIP_RESTING);
  });
});

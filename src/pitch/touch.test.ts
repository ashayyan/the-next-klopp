// PH-03: the touch drag read-out is a mono coordinate label (STYLE.md §7) to 0.1 m, and the lift
// clears a thumb while the slop keeps a tap a tap.
import { describe, expect, it } from "vitest";
import { TOUCH_LIFT_PX, TOUCH_SLOP_PX } from "./drag.ts";
import { touchAidText, touchReadout } from "./TouchDragAid.tsx";

describe("touch drag aid", () => {
  it("reads the position to 0.1 m, with the name in capitals when there is one", () => {
    expect(touchReadout({ x: 52.5, y: 30 }, "Stones")).toBe("STONES 52.5, 30.0");
    expect(touchReadout({ x: 0.04, y: 67.96 })).toBe("X, Y 0.0, 68.0");
  });

  it("lifts the disc above a thumb and keeps small jitters a tap", () => {
    expect(TOUCH_LIFT_PX).toBeGreaterThanOrEqual(44);
    expect(TOUCH_SLOP_PX).toBeGreaterThan(0);
    expect(TOUCH_SLOP_PX).toBeLessThan(TOUCH_LIFT_PX / 4);
  });

  it("lets a law demo replace the read-out text without changing the default", () => {
    expect(touchAidText({ x: 80, y: 30 }, "Attacker", "ATTACKER +1.3 M")).toBe("ATTACKER +1.3 M");
    expect(touchAidText({ x: 80, y: 30 }, "Attacker")).toBe("ATTACKER 80.0, 30.0");
  });
});

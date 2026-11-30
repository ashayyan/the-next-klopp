// @vitest-environment node
// The pitch-size start: a start Law 1 refuses is not accepted, and a start the snap moves does not make
// the board "moved" on mount (WR-A-02).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { pitchSizeProps } from "../schemas.ts";
import PitchSize from "./PitchSize.tsx";

describe("pitch-size start", () => {
  it("refuses a start whose goal line is not shorter than the touchline", () => {
    expect(pitchSizeProps.safeParse({ start: { length: 90, width: 90 } }).success).toBe(false);
    expect(pitchSizeProps.safeParse({ start: { length: 100, width: 100 } }).success).toBe(false);
    expect(pitchSizeProps.safeParse({ start: { length: 90, width: 45 } }).success).toBe(true);
    expect(pitchSizeProps.safeParse({}).success).toBe(true);
  });

  it("does not open as done when the snap moves the start", () => {
    // 91 snaps to 90 on a step of 2 (and 45 to 46): the clamped size is the origin, so nothing moved yet.
    const props = pitchSizeProps.parse({ start: { length: 91, width: 45 }, snap: 2 });
    const html = renderToStaticMarkup(
      <PitchSize
        props={props}
        stepId="s"
        quiz={[]}
        steps={[]}
        onDone={() => {}}
        headingId="h"
        visit={new Map()}
      />,
    );
    expect(html).not.toContain('data-done="true"');
  });
});

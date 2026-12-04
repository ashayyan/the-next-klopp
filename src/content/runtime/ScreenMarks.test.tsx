// The lesson title block (Phase 12, UI-03): one square per screen, the screen as a pixel numeral.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ScreenMarks, trackCodeOf } from "./ScreenMarks.tsx";

describe("ScreenMarks", () => {
  it("draws passed, current and coming screens as different marks", () => {
    const html = renderToStaticMarkup(
      <ScreenMarks trackId="t01-the-game" letter="A" index={2} total={5} />,
    );
    expect(html.split('data-mark="done"').length - 1).toBe(2);
    expect(html.split('data-mark="here"').length - 1).toBe(1);
    expect(html.split('data-mark="todo"').length - 1).toBe(2);
    expect(html).toContain(">03<");
    expect(html).toContain("/ 05");
    expect(html).toContain("T01 · PART A");
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain("accent");
  });

  it("fills every square once the lesson is finished", () => {
    const html = renderToStaticMarkup(
      <ScreenMarks trackId="t00-start-here" letter="A" index={4} total={5} finished />,
    );
    expect(html.split('data-mark="done"').length - 1).toBe(5);
  });

  it("reads the track code from the id", () => {
    expect(trackCodeOf("t04-watch-gym")).toBe("T04");
    expect(trackCodeOf("fixtures")).toBe("");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Checkbox, CheckboxGroup, changedName } from "./Checkbox.tsx";

const markup = (value: string[]) =>
  renderToStaticMarkup(
    <CheckboxGroup legend="Have you started any course?" value={value} onToggle={() => {}}>
      <Checkbox value="level-2" label="Level 2 Data Analysis" />
      <Checkbox value="none" label="None" />
    </CheckboxGroup>,
  );

describe("Checkbox and CheckboxGroup", () => {
  it("is a fieldset with a legend, and every row is a label of at least 44 px", () => {
    const html = markup([]);
    expect(html).toContain("<fieldset");
    expect(html).toContain("<legend");
    expect(html).toContain("Have you started any course?");
    expect(html.match(/<label /g)).toHaveLength(2);
    expect(html).toContain("min-h-11");
    expect(html).toContain("size-11");
    expect(html).toContain('data-checkbox-row="level-2"');
    expect(html).toContain("Level 2 Data Analysis");
  });

  it("the row label points at its box, so any part of the row ticks it", () => {
    const html = markup([]);
    const forId = /<label for="([^"]+)"/.exec(html)?.[1];
    expect(forId).toBeTruthy();
    expect(html).toContain(`id="${forId}"`);
  });

  it("draws the empty box at rest with the control border, so a row reads as a choice", () => {
    const html = markup([]);
    expect(html.match(/rounded-sm border-2 border-control-border/g)).toHaveLength(2);
    expect(html.match(/role="checkbox"/g)).toHaveLength(2);
  });

  it("the checked state is a chalk fill (DESIGN.md §5), never orange and never the danger colour", () => {
    const html = markup(["none"]);
    expect(html).toContain("group-data-checked:bg-ink");
    expect(html).toContain("group-data-checked:border-ink");
    expect(html).not.toContain("accent");
    expect(html).not.toContain("danger");
  });

  it("changedName names the one box a toggle changed", () => {
    expect(changedName(["a"], ["a", "b"])).toBe("b");
    expect(changedName(["a", "b"], ["a"])).toBe("b");
    expect(changedName(["a"], ["a"])).toBeUndefined();
  });
});

// The probe's readout: a prompt while nothing converts, the canonical metres once it does.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ConverterProbe, type ProbeInput } from "./ConverterProbe.tsx";
import { probeConvert } from "./probe.ts";

const PITCH = { length: 105, width: 68 };

function readout(input: ProbeInput): string {
  const html = renderToStaticMarkup(
    <ConverterProbe
      value={input}
      onChange={() => {}}
      result={probeConvert(input.provider, input.xText, input.yText, PITCH)}
    />,
  );
  return /data-readout="probe"[^>]*>([^<]*)</.exec(html)?.[1] ?? "";
}

describe("converter probe readout", () => {
  it("prompts for input while the fields are empty", () => {
    expect(readout({ provider: "statsbomb", xText: "", yText: "" })).toBe(
      "Type an x and a y to see the point in metres.",
    );
  });

  it("prompts, not a dash placeholder, when the input is out of range", () => {
    const text = readout({ provider: "statsbomb", xText: "130", yText: "40" });
    expect(text).toBe("Type an x and a y to see the point in metres.");
    expect(text).not.toContain("—");
  });

  it("shows the canonical point once the input converts", () => {
    expect(readout({ provider: "statsbomb", xText: "60", yText: "40" })).toBe(
      "Canonical x 52.50 m · y 34.00 m",
    );
  });
});

describe("converter probe readout type", () => {
  const html = (input: ProbeInput) =>
    renderToStaticMarkup(
      <ConverterProbe
        value={input}
        onChange={() => {}}
        result={probeConvert(input.provider, input.xText, input.yText, PITCH)}
      />,
    );

  it("sets the prompt in body type and only the numbers in mono", () => {
    const idle = /<p data-readout="probe"[^>]*class="([^"]*)"/.exec(
      html({ provider: "statsbomb", xText: "", yText: "" }),
    )?.[1];
    expect(idle).toContain("text-body");
    expect(idle).not.toContain("font-mono");
    const done = /<p data-readout="probe"[^>]*class="([^"]*)"/.exec(
      html({ provider: "statsbomb", xText: "60", yText: "40" }),
    )?.[1];
    expect(done).toContain("font-mono");
  });
});

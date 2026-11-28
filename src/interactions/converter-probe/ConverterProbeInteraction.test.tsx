// @vitest-environment node
// converter-probe (05-UI-SPEC "Registered interactions"): the interaction is done when the probe shows
// a converted value with no range error. The conversion is the Phase 3 code, so these tests check
// the interaction's own rules; typing in a real browser is the walker's (tests/oracles/converter-probe.ts).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { probeConvert } from "../../routes/dev-pitch/probe.ts";
import { INTERACTIONS } from "../registry.ts";
import { converterProbeProps } from "../schemas.ts";
import ConverterProbeInteraction, { initialProbe } from "./ConverterProbeInteraction.tsx";

const pitch = { length: 105, width: 68 };
const noop = () => {};
const render = () =>
  renderToStaticMarkup(
    <ConverterProbeInteraction
      props={{ provider: "wyscout" }}
      stepId="do-the-probe"
      quiz={[]}
      steps={[]}
      onDone={noop}
      headingId="h"
      visit={new Map()}
    />,
  );

describe("converter-probe", () => {
  it("starts on the step's provider with empty fields, and is not done", () => {
    expect(initialProbe({ provider: "wyscout" })).toEqual({
      provider: "wyscout",
      xText: "",
      yText: "",
    });
    expect(initialProbe({}).provider).toBe("statsbomb");
    const html = render();
    expect(html).not.toContain("data-done");
    expect(html).toContain("Enter provider coordinates to convert");
  });

  it("converts a valid point (done)", () => {
    const result = probeConvert("wyscout", "50", "50", pitch);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.point).toEqual({ x: 52.5, y: 34 });
  });

  it("reports an out-of-range value as an error on its field (not done)", () => {
    const result = probeConvert("wyscout", "150", "50", pitch);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.field).toBe("x");
      expect(result.message).toContain("x must be between 0 and 100");
    }
  });

  it("is registered as its own text version, with no switch", () => {
    const entry = INTERACTIONS.find((e) => e.id === "converter-probe");
    expect(entry?.fallback).toBe("same");
  });

  it("takes an optional provider from the known four", () => {
    expect(converterProbeProps.safeParse({}).success).toBe(true);
    expect(converterProbeProps.safeParse({ provider: "opta" }).success).toBe(true);
    expect(converterProbeProps.safeParse({ provider: "fifa" }).success).toBe(false);
  });
});

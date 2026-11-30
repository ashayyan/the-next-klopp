// @vitest-environment node
// `<ReplicaFrame frame callouts>` (07-15, D-12): a static practice copy for the app tour's hook, see
// and reveal screens. Closed values; anything else draws nothing (threat T-07-36).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { REPLICA_FRAMES } from "../../interactions/app-replica/frames.ts";
import { ReplicaFrame } from "./ReplicaFrame.tsx";

const html = (frame: string, callouts?: string) =>
  renderToStaticMarkup(
    callouts === undefined ? (
      <ReplicaFrame frame={frame} />
    ) : (
      <ReplicaFrame frame={frame} callouts={callouts} />
    ),
  );

describe("ReplicaFrame", () => {
  it("draws every frame as a visual and a still, with every control inert", () => {
    for (const frame of REPLICA_FRAMES) {
      const markup = html(frame);
      expect(markup, frame).toContain("data-visual");
      expect(markup, frame).toContain(`data-replica="${frame}"`);
      expect(markup, frame).toContain("data-scene-still");
      expect(markup, frame).toContain("Practice copy. Nothing you do here changes your progress.");
      expect(markup, frame).not.toContain("data-primary");
      expect(markup, frame).not.toContain("data-replica-session");
    }
  });

  it("puts the numbered list under the home copy, and leaves it out when callouts are off", () => {
    const on = html("home");
    expect(on).toContain("data-callouts");
    expect(on.indexOf("data-callouts")).toBeGreaterThan(on.indexOf("data-replica="));
    const off = html("home", "off");
    expect(off).not.toContain("data-callouts");
    expect(off).not.toContain("data-callout=");
  });

  it("draws nothing for an unknown frame or an unknown callouts value", () => {
    expect(html("settings")).toBe("");
    expect(html("")).toBe("");
    expect(html("home", "maybe")).toBe("");
  });
});

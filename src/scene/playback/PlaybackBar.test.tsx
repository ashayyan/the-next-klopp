import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { type Scene, sceneSchema } from "../schema.ts";
import { PlaybackBar } from "./PlaybackBar.tsx";
import { createPlaybackStore } from "./store.ts";

function fixture(name: string): Scene {
  const path = join(process.cwd(), "src", "scene", "fixtures", `${name}.json`);
  return sceneSchema.parse(JSON.parse(readFileSync(path, "utf8")));
}

function markup(hideReadout = false): string {
  const store = createPlaybackStore(fixture("authored"), { motion: "smooth" });
  return renderToStaticMarkup(<PlaybackBar store={store} hideReadout={hideReadout} />);
}

describe("PlaybackBar readout", () => {
  it("shows the numeric scene-time readout by default", () => {
    const html = markup();
    expect(html).toContain("0.0 s / 4.0 s");
    expect(html).toContain('type="range"');
    expect(html).toContain("Play");
  });

  it("hideReadout removes only the clock and keeps the scrubber and transport controls", () => {
    const html = markup(true);
    expect(html).not.toContain("0.0 s / 4.0 s");
    expect(html).toContain('type="range"');
    expect(html).toContain("Previous frame");
    expect(html).toContain("Next frame");
    expect(html).toContain("Speed");
  });
});

// @vitest-environment node
// Caption selection (D-43, D-45): pure functions of the scene time. The browser side (silent during
// play, speaks on a step, off setting) is the walker's tests/walker/captions.spec.ts.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { ScenePhase } from "../../schemas/lesson.ts";
import type { Scene } from "../schema.ts";
import { parseScene } from "../validate.ts";
import {
  BEFORE_FIRST_ACTION,
  CAPTION_MAX_WORDS,
  captionText,
  captionWordCount,
  contextCaption,
  eventIndexAt,
  longestCaption,
  phaseAt,
} from "./caption.ts";
import { SceneCaption } from "./SceneCaption.tsx";
import { createPlaybackStore } from "./store.ts";

function mustParse(input: unknown): Scene {
  const result = parseScene(input);
  if (!result.ok) throw new Error(result.issues.map((i) => i.message).join("; "));
  return result.scene;
}

const pt = (x: number, y: number) => ({ x, y });

const scene = mustParse({
  id: "test-chain",
  schemaVersion: 1,
  kind: "authored",
  label: "A short move",
  pitch: { length: 105, width: 68 },
  teams: [
    { id: "city", name: "Manchester City", side: "a", venue: "home", attack: { "1": "ltr" } },
  ],
  entities: [
    { id: "mangala", type: "player", team: "city", number: 4, name: "Eliaquim Mangala" },
    { id: "danilo", type: "player", team: "city", number: 2, name: "Danilo Luiz da Silva" },
    { id: "sane", type: "player", team: "city", number: 19, name: "Leroy Sané" },
    { id: "ball", type: "ball" },
  ],
  frames: [
    {
      t: 0,
      positions: { mangala: pt(20, 30), danilo: pt(30, 50), sane: pt(80, 30), ball: pt(20, 30) },
    },
    {
      t: 3,
      positions: { mangala: pt(25, 30), danilo: pt(40, 50), sane: pt(85, 30), ball: pt(40, 50) },
    },
    {
      t: 6.5,
      positions: { mangala: pt(25, 30), danilo: pt(40, 50), sane: pt(90, 34), ball: pt(90, 34) },
    },
  ],
  events: [
    {
      id: "ev-pass",
      type: "pass",
      t: 1,
      team: "city",
      player: "mangala",
      receiver: "danilo",
      start: pt(20, 30),
      end: pt(30, 50),
    },
    {
      id: "ev-carry",
      type: "carry",
      t: 3,
      team: "city",
      player: "danilo",
      start: pt(30, 50),
      end: pt(40, 50),
    },
    {
      id: "ev-shot",
      type: "shot",
      t: 6.5,
      team: "city",
      player: "sane",
      start: pt(90, 34),
      end: pt(105, 34),
      goal: true,
    },
  ],
  annotations: [],
  source: {
    type: "authored",
    sourceIds: [],
    licence: "project-authored",
    attribution: "Authored for The Next Klopp",
    shippable: true,
  },
});

const phases: ScenePhase[] = [
  { fromEvent: 0, name: "Build-up", nickname: "Build", text: "Slow and safe." },
  { fromEvent: 2, name: "Finish", nickname: "Finish", text: "The shot." },
];

describe("eventIndexAt", () => {
  it("is -1 before the first event", () => {
    expect(eventIndexAt(scene, 0)).toBe(-1);
    expect(eventIndexAt(scene, 0.99)).toBe(-1);
  });

  it("equals the event index exactly at its t and stays until the next event", () => {
    expect(eventIndexAt(scene, 1)).toBe(0);
    expect(eventIndexAt(scene, 2.999)).toBe(0);
    expect(eventIndexAt(scene, 3)).toBe(1);
    expect(eventIndexAt(scene, 6.5)).toBe(2);
    expect(eventIndexAt(scene, 100)).toBe(2);
  });

  it("is not moved by float noise from summed ticks", () => {
    expect(eventIndexAt(scene, 3 - 1e-12)).toBe(1);
  });
});

describe("phaseAt", () => {
  it("picks the phase whose fromEvent is the greatest at or below the index", () => {
    expect(phaseAt(phases, 0)?.name).toBe("Build-up");
    expect(phaseAt(phases, 1)?.name).toBe("Build-up");
    expect(phaseAt(phases, 2)?.name).toBe("Finish");
  });

  it("is undefined before the first phase and without phases", () => {
    expect(
      phaseAt([{ fromEvent: 1, name: "Finish", nickname: "Finish", text: "The shot." }], 0),
    ).toBeUndefined();
    expect(phaseAt(undefined, 3)).toBeUndefined();
  });
});

describe("captionText", () => {
  it("says to press Play before the first action", () => {
    expect(captionText(scene, -1, phases)).toBe(BEFORE_FIRST_ACTION);
    expect(BEFORE_FIRST_ACTION).toBe("Before the first action: press Play or step forward.");
  });

  it("joins the phase name and the event sentence with a colon", () => {
    expect(captionText(scene, 0, phases)).toBe(
      "Build-up: Eliaquim Mangala passes to Danilo Luiz da Silva",
    );
    expect(captionText(scene, 2, phases)).toBe("Finish: Leroy Sané shoots and scores");
  });

  it("is the event sentence alone without phases", () => {
    expect(captionText(scene, 1)).toBe("Danilo Luiz da Silva carries the ball");
  });
});

describe("contextCaption (a paused pitch question)", () => {
  it("names the latest event the learner can see and never the hidden decision", () => {
    const cut = { ...scene, events: scene.events.slice(0, 1) };
    expect(contextCaption(cut, 3, phases)).toBe(
      "Build-up: Eliaquim Mangala passes to Danilo Luiz da Silva",
    );
  });

  it("is null when no event has happened", () => {
    expect(contextCaption({ ...scene, events: [] }, 0, phases)).toBeNull();
  });
});

describe("the 20-word limit", () => {
  it("counts words as runs of non-space characters", () => {
    expect(captionWordCount("Build-up: Mangala passes to Danilo")).toBe(5);
  });

  it("reports the longest caption the phases can make", () => {
    const longest = longestCaption(scene, phases);
    expect(longest.words).toBeLessThanOrEqual(CAPTION_MAX_WORDS);
    expect(longest.text).toBe("Build-up: Eliaquim Mangala passes to Danilo Luiz da Silva");
  });

  it("exceeds the limit when a phase name is long enough", () => {
    const long = longestCaption(scene, [
      {
        fromEvent: 0,
        name: "A very long name that goes on and on and on and on and on",
        nickname: "Long",
        text: "Long.",
      },
    ]);
    expect(long.words).toBeGreaterThan(CAPTION_MAX_WORDS);
  });
});

describe("SceneCaption", () => {
  it("renders the before line at the start, with an empty live region", () => {
    // Server rendering reads the store's initial state; moving the clock is the walker's to check.
    const store = createPlaybackStore(scene, { motion: "stepped" });
    const html = renderToStaticMarkup(createElement(SceneCaption, { store, scene, phases }));
    expect(html).toContain('data-caption=""');
    expect(html).toContain(BEFORE_FIRST_ACTION);
    // The live region holds nothing until a step, a scrub that has rested or a pause.
    expect(html).toMatch(/<p data-caption-live="" aria-live="polite" class="sr-only"><\/p>/);
  });
});

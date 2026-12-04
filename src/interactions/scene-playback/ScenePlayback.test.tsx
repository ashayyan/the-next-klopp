// @vitest-environment node
// scene-playback (05-UI-SPEC "Registered interactions"). No DOM test environment here, so the
// rules are pure functions and the list is checked through its static HTML. Playing, scrubbing, the
// "Show on the pitch" presses and the clock reaching the end are driven in a browser by the walker
// through tests/oracles/scene-playback.ts.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { describeScene } from "../../pitch/legend/glyphIds.ts";
import { sceneInWindow } from "../../scene/playback/caption.ts";
import { PlaybackBar } from "../../scene/playback/PlaybackBar.tsx";
import { createPlaybackStore, defaultMotion } from "../../scene/playback/store.ts";
import type { Scene } from "../../scene/schema.ts";
import { parseScene } from "../../scene/validate.ts";
import { scenePlaybackProps } from "../schemas.ts";
import {
  describeEvent,
  eventLine,
  eventsInOrder,
  SceneEventList,
  SHOW_ON_PITCH,
  showAnnouncement,
} from "./SceneEventList.tsx";
import { END_TOLERANCE_S, PlaybackStage, reachedEnd } from "./ScenePlayback.tsx";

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
      id: "ev-shot",
      type: "shot",
      t: 6.5,
      team: "city",
      player: "sane",
      start: pt(90, 34),
      end: pt(105, 34),
      goal: true,
    },
    {
      id: "ev-pass",
      type: "pass",
      t: 0,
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

const noop = () => {};
const text = (html: string) => html.replace(/<[^>]+>/g, "");

describe("event wording", () => {
  const [pass, carry, shot] = eventsInOrder(scene);
  it("puts the events in time order", () => {
    expect(eventsInOrder(scene).map((e) => e.id)).toEqual(["ev-pass", "ev-carry", "ev-shot"]);
  });

  it("says who did what to whom", () => {
    if (!pass || !carry || !shot) throw new Error("scene has no events");
    expect(describeEvent(scene, pass)).toBe("Eliaquim Mangala passes to Danilo Luiz da Silva");
    expect(describeEvent(scene, carry)).toBe("Danilo Luiz da Silva carries the ball");
    expect(describeEvent(scene, shot)).toBe("Leroy Sané shoots and scores");
  });

  it("adds the time with one decimal", () => {
    if (!pass || !shot) throw new Error("scene has no events");
    expect(eventLine(scene, pass)).toBe("Eliaquim Mangala passes to Danilo Luiz da Silva, 0.0 s");
    expect(eventLine(scene, shot)).toBe("Leroy Sané shoots and scores, 6.5 s");
  });

  it("announces the moment shown", () => {
    if (!shot) throw new Error("scene has no events");
    expect(showAnnouncement(scene, shot)).toBe(
      "Showing Leroy Sané shoots and scores at 6.5 seconds.",
    );
  });
});

describe("the text version list", () => {
  const html = renderToStaticMarkup(<SceneEventList scene={scene} current={null} onShow={noop} />);

  it("is an ordered list with one item per event and a Show on the pitch button each", () => {
    expect(html.split("<li ").length - 1).toBe(3);
    expect(html.split("data-show-event=").length - 1).toBe(3);
    expect(text(html).split(SHOW_ON_PITCH).length - 1).toBe(3);
    expect(html.startsWith("<ol")).toBe(true);
  });

  it("keeps the visible words inside each button's name", () => {
    expect(html).toContain(
      `aria-label="${SHOW_ON_PITCH}: Eliaquim Mangala passes to Danilo Luiz da Silva, 0.0 s"`,
    );
  });

  it("marks only the event on the pitch as current", () => {
    const marked = renderToStaticMarkup(
      <SceneEventList scene={scene} current="ev-carry" onShow={noop} />,
    );
    expect(marked.split("aria-current").length - 1).toBe(1);
  });
});

describe("the text version list inside a window (08-13)", () => {
  // Events at 0 (pass), 3 (carry) and 6.5 s (shot): the window 2 to 7 holds the carry and the shot.
  const listed = (window?: readonly [number, number]) =>
    renderToStaticMarkup(
      <SceneEventList scene={scene} current={null} onShow={noop} window={window} />,
    );

  it("lists only the events inside the window", () => {
    const html = listed([2, 7]);
    expect(html.split("<li ").length - 1).toBe(2);
    expect(html).toContain('data-event="ev-carry"');
    expect(html).toContain('data-event="ev-shot"');
    expect(html).not.toContain('data-event="ev-pass"');
  });

  it("keeps an event that starts exactly on a window end and drops the ones outside", () => {
    const html = listed([3, 6.5]);
    expect(html).toContain('data-event="ev-carry"');
    expect(html).toContain('data-event="ev-shot"');
    expect(html).not.toContain('data-event="ev-pass"');
    expect(listed([0.5, 2.5]).split("<li ").length - 1).toBe(0);
  });

  it("lists every event without a window", () => {
    expect(listed().split("<li ").length - 1).toBe(3);
  });

  it("describes a windowed clip by its in-window events only", () => {
    const whole = describeScene(scene);
    const part = describeScene(sceneInWindow(scene, [2, 7]));
    expect(whole).toContain("1 pass");
    expect(part).not.toContain("pass");
    expect(part).toContain("1 shot");
  });
});

describe("done", () => {
  it("is not done at the start and is done on the last frame", () => {
    const store = createPlaybackStore(scene, { motion: "smooth" });
    expect(reachedEnd(store.getState())).toBe(false);
    store.getState().last();
    expect(reachedEnd(store.getState())).toBe(true);
  });

  it("counts the right end of the scrubber as the end when the last step falls short", () => {
    const store = createPlaybackStore(scene, { motion: "smooth" });
    store.getState().seek(6.5 - 0.04);
    expect(reachedEnd(store.getState())).toBe(true);
    store.getState().seek(6.5 - 2 * END_TOLERANCE_S);
    expect(reachedEnd(store.getState())).toBe(false);
  });

  it("starts paused, so nothing moves before input", () => {
    const store = createPlaybackStore(scene, { motion: defaultMotion(false) });
    expect(store.getState().playing).toBe(false);
    expect(store.getState().t).toBe(0);
  });

  it("starts Stepped under reduced motion", () => {
    expect(defaultMotion(true)).toBe("stepped");
  });

  it('"Show on the pitch" seeks the clock and pauses it', () => {
    const store = createPlaybackStore(scene, { motion: "stepped" });
    store.getState().play();
    store.getState().seek(3);
    expect(store.getState().t).toBe(3);
    expect(store.getState().playing).toBe(false);
  });
});

describe("window", () => {
  // The published Sane goal, 18.97 s long (the scene the lessons play).
  const sane = mustParse(
    JSON.parse(
      readFileSync(join(process.cwd(), "src", "scene", "fixtures", "reconstruction.json"), "utf8"),
    ),
  );
  const barText = (html: string) => text(html.replace(/<option[^>]*>[^<]*<\/option>/g, ""));

  it("opens the bar on the window start and spans only the window", () => {
    const store = createPlaybackStore(sane, { motion: "smooth", window: { from: 6, to: 18.97 } });
    const html = renderToStaticMarkup(<PlaybackBar store={store} />);
    expect(barText(html)).toContain("6.0 s / 19.0 s");
    expect(html).toContain('min="6"');
    expect(html).toContain('max="18.97"');
  });

  it("reads 0.0 s from the start of the scene without a window", () => {
    const store = createPlaybackStore(sane, { motion: "smooth" });
    const html = renderToStaticMarkup(<PlaybackBar store={store} />);
    expect(barText(html)).toContain("0.0 s / 19.0 s");
    expect(html).toContain('min="0"');
  });

  it("is done at the window end, not before, and not at the scene end", () => {
    const store = createPlaybackStore(sane, { motion: "smooth", window: { from: 6, to: 12 } });
    expect(reachedEnd(store.getState())).toBe(false);
    store.getState().seek(11.9);
    expect(reachedEnd(store.getState())).toBe(false);
    store.getState().last();
    expect(store.getState().t).toBe(12);
    expect(reachedEnd(store.getState())).toBe(true);
  });

  it("is a Zod tuple of seconds with from before to", () => {
    const ref = "wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json";
    expect(scenePlaybackProps.safeParse({ scene: ref, window: [6, 18.97] }).success).toBe(true);
    expect(scenePlaybackProps.safeParse({ scene: ref }).success).toBe(true);
    for (const bad of [[6, 6], [12, 6], [-1, 6], [6], [6, 7, 8], ["6", 9], [0, Number.NaN]]) {
      expect(scenePlaybackProps.safeParse({ scene: ref, window: bad }).success, String(bad)).toBe(
        false,
      );
    }
  });
});

describe("props schema", () => {
  it("takes one data ref", () => {
    const ref = "wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json";
    expect(scenePlaybackProps.safeParse({ scene: ref }).success).toBe(true);
    expect(scenePlaybackProps.safeParse({ scene: "../../etc/passwd" }).success).toBe(false);
    expect(scenePlaybackProps.safeParse({ scene: ref, extra: 1 }).success).toBe(false);
  });
});

describe("authored scenes (08-17, D-06, ADR 0024)", () => {
  const authored = mustParse(
    JSON.parse(
      readFileSync(
        join(import.meta.dirname, "..", "..", "..", "content", "scenes", "kick-off-positions.json"),
        "utf8",
      ),
    ),
  );
  const words = (html: string) => html.replace(/<[^>]+>/g, "");

  it("takes authored:<kebab id> next to a data ref, and nothing looser", () => {
    expect(scenePlaybackProps.safeParse({ scene: "authored:kick-off-positions" }).success).toBe(
      true,
    );
    expect(
      scenePlaybackProps.safeParse({ scene: "authored:kick-off-positions", window: [0, 3] })
        .success,
    ).toBe(true);
    for (const bad of ["authored:", "authored:Bad_Id", "authored:a/../b", "authored:a b"]) {
      expect(scenePlaybackProps.safeParse({ scene: bad }).success, bad).toBe(false);
    }
  });

  it("shows the Label above the legend, in place of a data credit", () => {
    const store = createPlaybackStore(authored, { motion: "stepped" });
    const html = renderToStaticMarkup(<PlaybackStage scene={authored} store={store} />);
    expect(words(html)).toContain("Illustration, not match data.");
    expect(words(html)).not.toContain("Licence:");
    expect(html.indexOf("data-illustration-label")).toBeLessThan(html.indexOf("Notation"));
  });

  it("keeps the source line of a scene that is not authored", () => {
    const store = createPlaybackStore(scene, { motion: "stepped" });
    const html = renderToStaticMarkup(
      <PlaybackStage scene={{ ...scene, kind: "reconstruction" }} store={store} />,
    );
    expect(words(html)).toContain("Licence:");
    expect(words(html)).not.toContain("Illustration, not match data.");
  });
});

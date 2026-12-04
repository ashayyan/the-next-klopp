import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CanvasLayer } from "./CanvasLayer.tsx";
import { Pitch } from "./Pitch.tsx";
import { type DraggableBinding, useDraggableEntity } from "./useDraggableEntity.ts";
import { canonicalToScreen, invertMatrix, type Matrix, makeView } from "./view.ts";

const root = process.cwd();

function markingIds(html: string): string[] {
  return [...html.matchAll(/data-marking="([a-z-]+)"/g)].map((m) => m[1] ?? "");
}

describe("<Pitch> crop (ADR 0023)", () => {
  const viewBoxOf = (html: string): string[] =>
    [...html.matchAll(/viewBox="([^"]+)"/g)].map((m) => m[1] ?? "");

  it("without crop both SVGs keep the whole stage", () => {
    expect(viewBoxOf(renderToStaticMarkup(<Pitch title="t" />))).toEqual([
      "-3 -3 111 74",
      "-3 -3 111 74",
    ]);
  });

  it("with crop both SVGs narrow to the same x range and the markings still draw", () => {
    const html = renderToStaticMarkup(<Pitch title="t" crop={{ from: 40, to: 105 }} />);
    expect(viewBoxOf(html)).toEqual(["40 -3 68 74", "40 -3 68 74"]);
    expect(html).toContain('data-marking="field-boundary"');
    expect(html).toContain("Pitch, 105 by 68 metres");
  });
});

describe("<Pitch> static markup", () => {
  const html = renderToStaticMarkup(<Pitch title="Pitch only" />);

  it("renders a bottom and a top SVG, the top one titled", () => {
    expect(html.match(/<svg/g)?.length).toBe(2);
    const bottom = html.indexOf("<svg");
    const top = html.indexOf("<svg", bottom + 1);
    expect(html.slice(bottom, top)).toContain('aria-hidden="true"');
    expect(html.slice(top)).toContain("<title");
    expect(html.slice(top)).toContain("Pitch, 105 by 68 metres — Pitch only");
    expect(html.slice(top)).toContain('role="img"');
  });

  it("holds the markings inside the canonical-root group", () => {
    const rootAt = html.indexOf("data-canonical-root");
    expect(rootAt).toBeGreaterThan(-1);
    expect(html.indexOf('data-layer="markings"')).toBeGreaterThan(rootAt);
  });

  it("draws the full Law 1 marking set", () => {
    expect(new Set(markingIds(html))).toEqual(
      new Set([
        "field-boundary",
        "halfway-line",
        "centre-circle",
        "centre-mark",
        "goal-area-left",
        "goal-area-right",
        "penalty-area-left",
        "penalty-area-right",
        "penalty-mark-left",
        "penalty-mark-right",
        "penalty-arc-left",
        "penalty-arc-right",
        "corner-arc-top-left",
        "corner-arc-top-right",
        "corner-arc-bottom-right",
        "corner-arc-bottom-left",
        "goal-left",
        "goal-right",
      ]),
    );
    expect(markingIds(html)).toHaveLength(18);
  });

  it("uses role=group when interactive", () => {
    const interactive = renderToStaticMarkup(<Pitch title="Board" interactive />);
    expect(interactive).toContain('role="group"');
    expect(interactive).not.toContain('role="img"');
  });

  it("draws the field at the scene's own size", () => {
    const small = renderToStaticMarkup(<Pitch title="Fulham" length={100} width={65} />);
    expect(small).toContain("Pitch, 100 by 65 metres — Fulham");
    expect(small).toContain('viewBox="-3 -3 106 71"');
  });
});

describe("<CanvasLayer> in the layer stack", () => {
  const html = renderToStaticMarkup(
    <Pitch title="Density" canvas={<CanvasLayer draw={() => {}} />} />,
  );

  it("orders bottom svg, then the canvas layer, then the titled top svg", () => {
    const bottom = html.indexOf("<svg");
    const canvas = html.indexOf('<canvas data-layer="canvas"');
    const top = html.indexOf("<svg", bottom + 1);
    expect(bottom).toBeGreaterThan(-1);
    expect(canvas).toBeGreaterThan(bottom);
    expect(top).toBeGreaterThan(canvas);
    expect(html.indexOf("<title")).toBeGreaterThan(top);
  });

  it("hides the canvas from assistive tech and from pointer events", () => {
    const tag = html.match(/<canvas[^>]*>/)?.[0] ?? "";
    expect(tag).toContain('aria-hidden="true"');
    expect(tag).toMatch(/pointer-events:\s*none/);
  });
});

// 3, 4, 6 or 8 hex digits after '#', ending at a word boundary.
const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/;

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else if (/\.(ts|tsx)$/.test(name)) out.push(path);
  }
  return out;
}

describe("palette lives only in generated token CSS", () => {
  it("finds no hex colour literal in pitch, scene or dev-pitch TypeScript", () => {
    const files = ["src/pitch", "src/scene", "src/routes"]
      .flatMap((d) => walk(join(root, d)))
      .filter((f) => /pitch|scene/.test(relative(root, f).replaceAll("\\", "/")));
    expect(files.length).toBeGreaterThan(0);
    const offenders = files.filter((f) => HEX.test(readFileSync(f, "utf8")));
    expect(offenders.map((f) => relative(root, f))).toEqual([]);
  });

  it("declares every 03-UI-SPEC token in src/styles/tokens.css", () => {
    const css = readFileSync(join(root, "src/styles/tokens.css"), "utf8");
    const tokens = [
      "--surface-page",
      "--surface-panel",
      "--accent",
      "--danger",
      "--ink",
      "--ink-muted",
      "--control-border",
      "--pitch-runoff",
      "--pitch-surface",
      "--pitch-line",
      "--team-a",
      "--team-a-ink",
      "--team-b",
      "--team-b-fill",
      "--team-b-ink",
      "--ball-fill",
      "--ball-ring",
      "--zone-fill",
      "--zone-line",
      "--highlight",
      "--density-mark",
      "--label-bg",
      "--label-border",
      "--font-sans",
      "--font-mono",
      "--space-xs",
      "--space-sm",
      "--space-md",
      "--space-lg",
      "--space-xl",
      "--space-2xl",
      "--space-3xl",
    ];
    const missing = tokens.filter((t) => !new RegExp(`^\\s*${t}:`, "m").test(css));
    expect(missing).toEqual([]);
  });
});

describe("onPitchClick (ADR 0014)", () => {
  it("adds no markup: the handler is an event listener, not an attribute", () => {
    const plain = renderToStaticMarkup(<Pitch title="Same" />);
    const clickable = renderToStaticMarkup(<Pitch title="Same" onPitchClick={() => {}} />);
    expect(clickable).toBe(plain);
    expect(clickable).not.toContain("onclick");
  });
});

const TAP_VIEW = makeView({
  length: 105,
  width: 68,
  runoff: 3,
  orientation: "horizontal",
  cssWidth: 840,
});

/** Calls the hook under server render and hands its binding out; the handlers are then driven by hand. */
function Probe({
  calls,
  onBinding,
}: {
  calls: string[];
  onBinding: (b: DraggableBinding) => void;
}) {
  onBinding(
    useDraggableEntity({
      position: { x: 50, y: 30 },
      view: TAP_VIEW,
      pitch: { length: 105, width: 68 },
      onMove: (p) => calls.push(`move ${p.x},${p.y}`),
      onEnd: (p) => calls.push(`end ${p.x},${p.y}`),
      onTap: (p) => calls.push(`tap ${p.x},${p.y}`),
    }),
  );
  return null;
}

describe("useDraggableEntity onTap (ADR 0014)", () => {
  const view = TAP_VIEW;
  // A canonical-root group whose screen matrix is the view's CSS matrix (the container at 0, 0).
  const inverse = (() => {
    const [a, b, c, d, e, f] = invertMatrix([...view.cssMatrix] as unknown as Matrix);
    return { a, b, c, d, e, f };
  })();
  const root = {
    getScreenCTM: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, inverse: () => inverse }),
  };
  const target = {
    closest: (selector: string) => (selector === "[data-canonical-root]" ? root : null),
    setPointerCapture: () => {},
    hasPointerCapture: () => false,
    releasePointerCapture: () => {},
  };

  function setup() {
    const calls: string[] = [];
    let binding: DraggableBinding | undefined;
    renderToStaticMarkup(
      <Probe
        calls={calls}
        onBinding={(b) => {
          binding = b;
        }}
      />,
    );
    const hit = (binding as DraggableBinding).hit;
    const px = (p: { x: number; y: number }) => canonicalToScreen(view, p);
    const event = (p: { x: number; y: number }) =>
      ({
        pointerId: 1,
        pointerType: "mouse",
        button: 0,
        clientX: px(p).x,
        clientY: px(p).y,
        currentTarget: target,
        preventDefault: () => {},
      }) as never;
    return { calls, hit, event };
  }

  it("a pointer-up with no movement fires onTap with the pointer position, and never onEnd", () => {
    const { calls, hit, event } = setup();
    hit.onPointerDown(event({ x: 50, y: 30 }));
    hit.onPointerUp(event({ x: 50, y: 30 }));
    expect(calls).toEqual(["tap 50,30"]);
  });

  it("a tap reports the canonical point under the pointer, clamped and rounded to 0.1 m", () => {
    const { calls, hit, event } = setup();
    hit.onPointerDown(event({ x: 50, y: 30 }));
    hit.onPointerUp(event({ x: 50.04, y: 30.03 }));
    expect(calls).toEqual(["tap 50,30"]);
  });

  it("a drag that moved fires onMove then onEnd, and never onTap", () => {
    const { calls, hit, event } = setup();
    hit.onPointerDown(event({ x: 50, y: 30 }));
    hit.onPointerMove(event({ x: 60, y: 35 }));
    hit.onPointerUp(event({ x: 60, y: 35 }));
    expect(calls).toEqual(["move 60,35", "end 60,35"]);
  });
});

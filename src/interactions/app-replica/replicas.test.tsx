// @vitest-environment node
// The app tour's practice copies (07-15, D-12, UI-SPEC "App tour" and V5), as static markup and as
// element trees. The pressed-control paths run in a real browser in the walker (tests/oracles/
// app-replica.ts, run once the lesson ships in 07-19); there is no DOM test library in this repo.
import { readFileSync } from "node:fs";
import { isValidElement, type ReactElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { appReplicaProps } from "../schemas.ts";
import {
  PRACTICE_LINE,
  PRACTICE_NOTE_LINE,
  REPLICA_CALLOUTS,
  REPLICA_FRAMES,
  TASK_FRAME,
} from "./frames.ts";
import {
  AppBarReplica,
  HomeReplica,
  RecapReplica,
  ShortSessionReplica,
  StaticReplica,
} from "./replicas.tsx";

const getProgressStore = vi.hoisted(() => vi.fn());
vi.mock("../../progress/store.ts", () => ({ getProgressStore }));

const VOID = new Set(["input", "br", "hr", "img", "meta", "link"]);
const INTERACTIVE = new Set(["button", "a", "textarea", "input", "select"]);

/** Interactive tags with no `inert` ancestor, from the markup React wrote (well formed). */
function controlsOutsideInert(html: string): string[] {
  const stack: boolean[] = [];
  const found: string[] = [];
  for (const m of html.matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*)>/gi)) {
    const closing = m[1];
    const name = (m[2] ?? "").toLowerCase();
    const attrs = m[3] ?? "";
    if (closing) {
      stack.pop();
      continue;
    }
    const inert = /\sinert(?:=|\s|$|\/)/.test(` ${attrs}`);
    const inside = stack.some(Boolean);
    if (INTERACTIVE.has(name) && !inside && !inert) found.push(`${name}${attrs}`);
    if (!VOID.has(name) && !attrs.endsWith("/")) stack.push(inert);
  }
  return found;
}

/** Every element of a returned tree, without rendering function components. */
function elements(node: ReactNode, out: ReactElement<Record<string, unknown>>[] = []) {
  if (Array.isArray(node)) {
    for (const child of node) elements(child, out);
  } else if (isValidElement<Record<string, unknown>>(node)) {
    out.push(node);
    elements(node.props.children as ReactNode, out);
  }
  return out;
}

const escaped = (s: string) => s.replace(/'/g, "&#x27;");

describe("every practice copy", () => {
  it.each(REPLICA_FRAMES)(
    "%s: panel, first line, no primary, quiet buttons, at most 3 callouts",
    (frame) => {
      const html = renderToStaticMarkup(<StaticReplica frame={frame} />);
      expect(html).toContain(`data-replica="${frame}"`);
      expect(html).toContain('data-surface="panel"');
      expect(html).toContain("max-w-100");
      // The first text inside the panel is the practice-copy line.
      const panel = html.slice(html.indexOf("<div", html.indexOf("data-replica=")));
      const texts = panel
        .replace(/<[^>]*>/g, "|")
        .split("|")
        .filter(Boolean);
      expect(texts[0]).toBe(PRACTICE_LINE);
      expect(html).not.toContain("data-primary");
      expect(html).not.toContain('data-variant="primary"');
      expect(html).not.toContain("bg-accent");
      expect((html.match(/data-callout="/g) ?? []).length).toBe(REPLICA_CALLOUTS[frame].length);
      expect(REPLICA_CALLOUTS[frame].length).toBeLessThanOrEqual(3);
      // Static copies have no working control at all.
      expect(controlsOutsideInert(html)).toEqual([]);
    },
  );

  it("puts the numbered list under the frame, one item per balloon, in the same order", () => {
    const html = renderToStaticMarkup(<HomeReplica />);
    expect(html.indexOf("data-callouts")).toBeGreaterThan(
      html.lastIndexOf("Short session, about 4 min</button>"),
    );
    const items = [...html.matchAll(/<li[^>]*>([^<]*)<\/li>/g)].map((m) => m[1]);
    expect(items).toEqual(REPLICA_CALLOUTS.home.map(escaped));
    const balloons = [...html.matchAll(/data-callout="(\d)"/g)].map((m) => m[1]);
    expect(balloons).toEqual(["1", "2", "3"]);
  });

  it("leaves out the balloons and the list when callouts are off", () => {
    const html = renderToStaticMarkup(<HomeReplica callouts={false} />);
    expect(html).not.toContain("data-callouts");
    expect(html).not.toContain("data-callout=");
  });
});

describe("home copy", () => {
  it("shows one demo lesson and the quiet short-session button", () => {
    const html = renderToStaticMarkup(<HomeReplica />);
    expect(html).toContain("How big is a pitch?");
    expect(html).toContain("Short session, about 4 min");
    expect(html).toContain("Start: How big is a pitch?");
    expect(html).not.toContain("data-replica-session");
  });

  it("makes only the short-session button live when the task is to tap it", () => {
    const html = renderToStaticMarkup(<HomeReplica onShortSession={() => undefined} />);
    const live = controlsOutsideInert(html);
    expect(live).toHaveLength(1);
    expect(live[0]).toContain("data-replica-session");
  });

  it("wires the live button to the handler it was given", () => {
    const pressed = vi.fn();
    const tree = elements(HomeReplica({ onShortSession: pressed }));
    const live = tree.filter((e) => "data-replica-session" in e.props);
    expect(live).toHaveLength(1);
    const press = live[0]?.props.onClick as (() => void) | undefined;
    expect(press).toBeTypeOf("function");
    press?.();
    expect(pressed).toHaveBeenCalledTimes(1);
  });
});

describe("short-session and recap copies", () => {
  it("shows the short-session start screen and its way out", () => {
    const html = renderToStaticMarkup(<ShortSessionReplica />);
    expect(html).toContain("Short session");
    expect(html).toContain("One short lesson");
    expect(html).toContain("enough");
    expect(controlsOutsideInert(html)).toEqual([]);
  });

  it("renders the real recap card with the welcome-back words and one easy first step", () => {
    const html = renderToStaticMarkup(<RecapReplica />);
    expect(html).toContain("data-recap");
    expect(html).toContain("Welcome back");
    expect(html).toContain("Last time:");
    expect(html).toContain("Start with 3 review cards");
    expect(html).not.toMatch(/\d+ days?/);
  });

  it("keeps the lesson page to one h1: the copy shows its heading as a plain line", () => {
    const html = renderToStaticMarkup(<RecapReplica />);
    expect(html).not.toContain("<h1");
    expect(html).toContain("Welcome back");
  });
});

describe("app bar copy and the practice popover", () => {
  it("makes only the confusion control live when the task is to open it", () => {
    const html = renderToStaticMarkup(<AppBarReplica live />);
    const live = controlsOutsideInert(html);
    expect(live).toHaveLength(1);
    expect(live[0]).toContain(escaped("I'm confused here"));
  });

  it("gives the real confusion control the practice line and no save handler", () => {
    const tree = elements(AppBarReplica({ live: true }));
    const bar = tree.find((e) => typeof e.type === "function" && e.type.name === "PracticeBar");
    expect(bar).toBeDefined();
    if (!bar) throw new Error("PracticeBar not found");
    const inner = elements((bar.type as (p: unknown) => ReactNode)(bar.props));
    const confusion = inner.find((e) => "helperText" in e.props);
    expect(confusion?.props.helperText).toBe(PRACTICE_NOTE_LINE);
    expect(confusion?.props.onSave).toBeUndefined();
  });

  it("never reaches the progress system: no store call, no import of one", () => {
    renderToStaticMarkup(<AppBarReplica live />);
    expect(getProgressStore).not.toHaveBeenCalled();
    // Only the type of the demo recap comes from the progress folder.
    for (const file of ["replicas.tsx", "AppReplica.tsx", "frames.ts"]) {
      const source = readFileSync(new URL(`./${file}`, import.meta.url), "utf8");
      for (const line of source.split("\n").filter((l) => /^import /.test(l))) {
        if (/progress\//.test(line)) expect(line, file).toMatch(/^import type /);
        expect(line, file).not.toMatch(/store|feedback|dexie|saveFeedback/i);
      }
    }
  });
});

describe("app-replica props", () => {
  it("accepts a task with the frame its control lives on, and refuses a mismatch", () => {
    for (const [task, frame] of Object.entries(TASK_FRAME)) {
      expect(appReplicaProps.safeParse({ frame, task }).success, task).toBe(true);
    }
    expect(appReplicaProps.safeParse({ frame: "recap", task: "tap-short-session" }).success).toBe(
      false,
    );
    expect(appReplicaProps.safeParse({ frame: "home", task: "open-confusion" }).success).toBe(
      false,
    );
    expect(appReplicaProps.safeParse({ frame: "recap", task: "none" }).success).toBe(true);
  });

  it("refuses an unknown frame, an unknown task and extra keys", () => {
    expect(appReplicaProps.safeParse({ frame: "settings", task: "none" }).success).toBe(false);
    expect(appReplicaProps.safeParse({ frame: "home", task: "tap-everything" }).success).toBe(
      false,
    );
    expect(appReplicaProps.safeParse({ frame: "home", task: "none", extra: 1 }).success).toBe(
      false,
    );
    expect(appReplicaProps.safeParse({ frame: "home" }).success).toBe(false);
  });
});

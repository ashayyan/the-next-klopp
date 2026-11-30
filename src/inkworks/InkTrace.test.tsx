import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { circlePath, InkTrace, rectPath } from "./InkTrace.tsx";

const svg = (node: React.ReactNode) => renderToStaticMarkup(<svg aria-hidden="true">{node}</svg>);

describe("InkTrace (ADR 0021)", () => {
  it("draws an ink line over a label-bg halo, named by its phase, with no fill", () => {
    const html = svg(<InkTrace d="M0 0H10" phase="010" />);
    expect(html).toContain('data-ink-trace="010"');
    expect(html).toContain('fill="none"');
    expect(html).toContain('stroke="var(--ink)"');
    expect(html).toContain('stroke="var(--label-bg)"');
    expect(html).not.toMatch(/accent|answer|highlight/);
    expect(html.match(/pathLength="1"/g)).toHaveLength(2);
  });

  it("draws in with the draw-line keyframe over --duration-draw, a whole-outline dash", () => {
    const html = svg(<InkTrace d="M0 0H10" phase="a" />);
    expect(html).toContain("animate-[draw-line_var(--duration-draw)_var(--ease-ui)_both]");
    expect(html).toContain("stroke-dasharray:1");
    expect(html).toContain("--gap-length:1");
  });

  it("keeps a 2 px line on any scale through u", () => {
    const html = svg(<InkTrace d="M0 0H10" phase="a" u={0.5} />);
    expect(html).toContain('stroke-width="1"');
    expect(html).toContain('stroke-width="2.5"');
  });

  it("is instant under reduced motion: the global rule zeroes every animation", () => {
    const css = readFileSync(join(import.meta.dirname, "..", "index.css"), "utf8");
    const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    expect(reduced).toContain("animation-duration: 0ms !important");
    expect(css).toContain("@keyframes draw-line");
  });

  it("builds closed rectangle and circle outlines", () => {
    expect(rectPath(1, 2, 3, 4)).toBe("M1 2H4V6H1Z");
    expect(circlePath(10, 10, 5)).toBe("M5 10a5 5 0 1 0 10 0a5 5 0 1 0 -10 0");
  });
});

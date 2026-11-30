// The org chart of the Role Map (07-UI-SPEC "Role Map" 2, D-31, D-35): one positioned container with an SVG
// line layer under HTML node buttons, so text wraps and focus stay native while the drawing is static.
// All 15 roles sit in 7 group columns under the dashed bar "Owners and board"; a reporting line is a
// solid ink elbow when a source states it and a dashed elbow when it is the typical structure. Senior
// roles carry a 2 px ink top border and the description "Full card"; supporting roles "Short card".
// Nodes are buttons in focus order (tier by tier, column by column); Enter or Space selects.
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { InkTrace, rectPath } from "../../inkworks/InkTrace.tsx";
import {
  FULL_CARD,
  GROUP_TITLE,
  LEGEND_STATED,
  LEGEND_TYPICAL,
  OWNERS_AND_BOARD,
  SHORT_CARD,
  YOUR_TARGET,
} from "../../roles/copy.ts";
import { chartGeometry } from "../../roles/geometry.ts";
import { type LayoutCard, layoutRoles } from "../../roles/layout.ts";
import { ROLE_GROUP_IDS } from "../../schemas/roleCards.ts";
import { Badge } from "../../ui/lesson/Badge.tsx";

/** What the chart draws before it has measured itself (and in static markup tests). */
const FALLBACK_WIDTH = 960;

export interface OrgChartCard extends LayoutCard {
  tier: "senior" | "supporting";
  shortTitle: string;
}

export interface OrgChartProps {
  cards: readonly OrgChartCard[];
  selectedId: string;
  targetId?: string | undefined;
  onSelect: (id: string) => void;
}

const FULL_ID = "role-map-desc-full";
const SHORT_ID = "role-map-desc-short";

function Swatch({ dashed }: { dashed: boolean }) {
  return (
    <svg width="32" height="8" viewBox="0 0 32 8" aria-hidden="true" className="shrink-0">
      <line
        x1="0"
        y1="4"
        x2="32"
        y2="4"
        strokeWidth="1.5"
        strokeDasharray={dashed ? "6 4" : undefined}
        className={dashed ? "stroke-control-border" : "stroke-ink"}
      />
    </svg>
  );
}

export function OrgChart({ cards, selectedId, targetId, onSelect }: OrgChartProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(FALLBACK_WIDTH);
  const layout = useMemo(() => layoutRoles(cards), [cards]);
  const geo = useMemo(() => chartGeometry(layout, width), [layout, width]);
  const cardOf = useMemo(() => new Map(cards.map((card) => [card.id, card])), [cards]);

  useLayoutEffect(() => {
    const element = wrap.current;
    if (!element) return;
    const measure = () =>
      setWidth(Math.round(element.getBoundingClientRect().width) || FALLBACK_WIDTH);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // The line layer starts under the bar, so no text sits over a drawing (axe cannot judge the contrast of text over an image).
  const barBottom = geo.bar.y + geo.bar.h;
  // Dashed lines first, so a solid line is never hidden under a dashed one.
  const edges = [...geo.edges].sort((a, b) => Number(a.stated) - Number(b.stated));
  // The Inkworks layer (ADR 0021): the selected role is the chart's one driver value; an ink outline
  // is drawn in round its node each time the selection changes.
  const picked = geo.rects[selectedId];

  return (
    <div data-org-chart="">
      <span id={FULL_ID} className="sr-only">
        {FULL_CARD}
      </span>
      <span id={SHORT_ID} className="sr-only">
        {SHORT_CARD}
      </span>
      <div ref={wrap} className="relative w-full" style={{ height: geo.height }}>
        <svg
          aria-hidden="true"
          width={width}
          height={geo.height - barBottom}
          viewBox={`0 ${barBottom} ${width} ${geo.height - barBottom}`}
          className="pointer-events-none absolute left-0 overflow-visible"
          style={{ top: barBottom }}
        >
          {edges.map((edge) => (
            <path
              key={`${edge.from}>${edge.to}`}
              d={edge.d}
              fill="none"
              strokeWidth="1.5"
              strokeDasharray={edge.stated ? undefined : "6 4"}
              data-line={edge.stated ? "stated" : "typical"}
              data-from={edge.from}
              data-to={edge.to}
              className={edge.stated ? "stroke-ink" : "stroke-control-border"}
            />
          ))}
          {picked ? (
            <InkTrace
              d={rectPath(picked.x - 4, picked.y - 4, picked.w + 8, picked.h + 8)}
              phase={selectedId}
            />
          ) : null}
        </svg>

        {ROLE_GROUP_IDS.map((group, col) => (
          <div
            key={group}
            data-column-head={group}
            className="absolute truncate text-ink-muted text-label"
            style={{ left: geo.headX[col], top: 0, width: geo.nodeW }}
          >
            {GROUP_TITLE[group]}
          </div>
        ))}

        <div
          data-board-bar=""
          className="absolute flex items-center justify-center border border-control-border border-dashed text-ink text-label"
          style={{ left: geo.bar.x, top: geo.bar.y, width: geo.bar.w, height: geo.bar.h }}
        >
          {OWNERS_AND_BOARD}
        </div>

        {layout.nodes.map((node) => {
          const card = cardOf.get(node.id);
          const rect = geo.rects[node.id];
          if (!card || !rect) return null;
          const senior = card.tier === "senior";
          const selected = node.id === selectedId;
          return (
            <button
              key={node.id}
              type="button"
              data-role-node={node.id}
              data-tier={card.tier}
              aria-pressed={selected}
              aria-describedby={senior ? FULL_ID : SHORT_ID}
              onClick={() => onSelect(node.id)}
              className={`absolute rounded-sm border px-1.5 py-1.5 text-left text-ink outline-offset-2 hov:bg-surface-raised fv:outline-2 fv:outline-focus-ring ${
                selected
                  ? "border-ink bg-surface-raised shadow-[inset_0_0_0_1px_var(--ink)]"
                  : "border-control-border bg-surface-panel"
              } ${senior ? "border-t-2 border-t-ink" : ""}`}
              style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
            >
              <span
                data-node-title=""
                className="line-clamp-2 break-words font-semibold text-label"
              >
                {card.shortTitle}
              </span>
              {node.id === targetId ? (
                <span className="absolute -top-5 right-1">
                  <Badge kind="neutral">{YOUR_TARGET}</Badge>
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <ul
        data-chart-legend=""
        className="m-0 mt-4 flex list-none flex-wrap gap-x-6 gap-y-2 p-0 text-ink text-label"
      >
        <li className="flex items-center gap-2">
          <Swatch dashed={false} />
          {LEGEND_STATED}
        </li>
        <li className="flex items-center gap-2">
          <Swatch dashed />
          {LEGEND_TYPICAL}
        </li>
      </ul>
    </div>
  );
}

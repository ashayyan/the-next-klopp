// `<Stat>` (05-UI-SPEC "<Stat>"): a number that matters, from the registry (`source` plus `value`)
// or from a versioned pipeline output (`data="<dataset>/<version>/<file>#<pointer>"`), with its
// `unit`. Inline: value and unit in mono tabular-nums weight 600, then the prose children, then
// the chip. Figure: through StatCard, chip after the caption. A data-bound value shows "…" while
// its file loads and "—" when it is missing or invalid; the chip still opens and says why.
// Attribute values are strings (no expressions), so `digits` is "1", not {1}.
import type { ReactNode } from "react";
import { StatCard } from "../../ui/data/StatCard.tsx";
import { splitDataRef, useDataRef } from "../data.ts";
import { dataCitationKey, datasetOf, useClaimScope } from "./claimContext.ts";
import { formatStatValue } from "./claimFormat.ts";
import { SourceChip } from "./SourceChip.tsx";

export type StatStatus = "ready" | "loading" | "missing" | "invalid" | "error";

export const VALUE_UNAVAILABLE =
  "Value unavailable: the data file didn’t load. Run npm run data, then reload this page.";

/** The popover's first row for a data-bound value that is not there. */
export function statProblem(status: StatStatus): string | undefined {
  return status === "missing" || status === "invalid" || status === "error"
    ? VALUE_UNAVAILABLE
    : undefined;
}

export interface StatViewProps {
  status: StatStatus;
  /** The formatted value ("18.4", "−2.5"); used when status is ready. */
  value?: string;
  unit?: string;
  /** The chip's citation: a registry id, or `data:<dataset>/<version>`. */
  cite: string;
  /** The JSON Pointer read, for the popover's Data row. */
  field?: string;
  variant?: "inline" | "figure";
  children?: ReactNode;
}

/** The value as shown for a status: "…" loading, "—" not available. */
function shownValue(status: StatStatus, value: string | undefined): string {
  if (status === "loading") return "…";
  if (status !== "ready" || value === undefined) return "—";
  return value;
}

export function StatView({
  status,
  value,
  unit,
  cite,
  field,
  variant = "inline",
  children,
}: StatViewProps) {
  const scope = useClaimScope();
  const dataset = datasetOf(scope, cite);
  const data =
    dataset && field !== undefined
      ? `${dataset.dataset} ${dataset.version}, field ${field}`
      : undefined;
  const ready = status === "ready" && value !== undefined;

  if (variant === "figure") {
    return (
      <StatCard
        figures={[
          {
            value: value ?? "",
            unit,
            label: typeof children === "string" ? children : "stat",
            status: ready ? undefined : status === "loading" ? "loading" : "missing",
            caption: (
              <>
                {children}
                <SourceChip cite={cite} problem={statProblem(status)} data={data} size="target" />
              </>
            ),
          },
        ]}
      />
    );
  }

  return (
    <span data-stat data-status={status}>
      <span
        data-stat-value
        aria-busy={status === "loading" ? true : undefined}
        className="whitespace-nowrap font-mono font-semibold tabular-nums"
      >
        {shownValue(status, value)}
        {ready && unit ? ` ${unit}` : ""}
      </span>
      {children ? <> {children}</> : null}
      <SourceChip cite={cite} problem={statProblem(status)} data={data} />
    </span>
  );
}

export interface StatProps {
  /** Registry id (or alias) of the source; use with `value`. */
  source?: string;
  /** `<dataset>/<version>/<file>#<JSON Pointer>` of a published pipeline output. */
  data?: string;
  /** The authored value, as written (for a registry-sourced stat). */
  value?: string;
  unit?: string;
  /** Decimal places for the shown value, as a string ("1"). */
  digits?: string;
  variant?: "inline" | "figure";
  children?: ReactNode;
}

export function Stat({ source, data, value, unit, digits, variant, children }: StatProps) {
  const state = useDataRef(data);
  const parts = data === undefined ? null : splitDataRef(data);
  const key = parts ? dataCitationKey(parts.file) : null;

  if (data !== undefined) {
    const status: StatStatus = state === null ? "loading" : state.status;
    const formatted =
      state?.status === "ready" ? (formatStatValue(state.value, digits) ?? undefined) : undefined;
    // A value that is there but is not a number counts as invalid: never show a wrong figure.
    const settled = status === "ready" && formatted === undefined ? "invalid" : status;
    return (
      <StatView
        status={parts ? settled : "invalid"}
        value={formatted}
        unit={unit}
        cite={key ?? source ?? data}
        field={parts?.pointer || undefined}
        variant={variant}
      >
        {children}
      </StatView>
    );
  }

  return (
    <StatView
      status={value === undefined ? "missing" : "ready"}
      value={value === undefined ? undefined : (formatStatValue(value, digits) ?? value)}
      unit={unit}
      cite={source ?? ""}
      variant={variant}
    >
      {children}
    </StatView>
  );
}

// `pitch-size` (07 D-05, 07-UI-SPEC "pitch-size interaction"): two labelled steppers drive one value,
// the pitch `{ length, width }` in whole metres inside the Law 1 ranges, and a readout says whether
// that size is allowed under Law 1, for international matches and against Premier League Rule K.17.
// Everything on screen is a pure function of that one value (Inkworks rule 1); the thresholds live in
// model.ts and the walker oracle imports the same functions. The tracer draws the steppers and the
// readout only; the draggable corner, the fixed 120 x 90 m frame and the glyphs arrive in 07-04
// without changing the driver value or the props shape.
//
// Done when the value has moved away from `start`. Display mode draws no controls and reports done
// once on mount.
import { useLayoutEffect, useRef, useState } from "react";
import { NumberInput } from "../../ui/Field.tsx";
import { CheckIcon, CrossIcon } from "../../ui/icons/index.tsx";
import type { PitchSizeProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import {
  clampSize,
  internationalLine,
  k17Line,
  LAW1,
  law1Line,
  readout,
  type PitchSize as Size,
  sizeLabel,
} from "./model.ts";

const DEFAULT_START: Size = { length: 90, width: 45 };

/** What the learner typed that sits outside the Law 1 range: kept on screen until the field commits. */
type Draft = { length?: number; width?: number };

function Line({ ok, children }: { ok: boolean; children: string }) {
  return (
    <span className="flex items-start gap-2">
      {ok ? <CheckIcon className="mt-0.5 size-4" /> : <CrossIcon className="mt-0.5 size-4" />}
      <span className="min-w-0">{children}</span>
    </span>
  );
}

export default function PitchSize({ props, onDone }: InteractionComponentProps<PitchSizeProps>) {
  const start = props.start ?? DEFAULT_START;
  const snap = props.snap ?? 1;
  const interactive = (props.mode ?? "interactive") === "interactive";
  const [size, setSize] = useState<Size>(() => clampSize(start, snap));
  const [draft, setDraft] = useState<Draft>({});
  const called = useRef(false);
  const moved = size.length !== start.length || size.width !== start.width;
  const done = interactive ? moved : true;

  // A layout effect, so the step CTA appears in the same commit as data-done (no frame between).
  useLayoutEffect(() => {
    if (!done || called.current) return;
    called.current = true;
    onDone();
  }, [done, onDone]);

  if (!interactive) return <div data-pitch-size="" data-done="true" className="hidden" />;

  const change = (field: keyof Size) => (value: number | null) => {
    if (value === null) return;
    const next = clampSize({ ...size, [field]: value }, snap);
    setSize(next);
    // A typed value outside the range stays in the box until the field commits, so typing "105"
    // is not rewritten to "90" at the first key.
    setDraft((prev) => ({ ...prev, [field]: value === next[field] ? undefined : value }));
  };
  const commit = () => setDraft({});

  const verdict = readout(size);
  const widthMax = Math.min(LAW1.width[1], size.length - 1);

  return (
    <div
      data-pitch-size=""
      data-done={done ? "true" : undefined}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {props.prompt ? <p className="text-body text-ink">{props.prompt}</p> : null}
      <div className="grid min-w-0 grid-cols-1 gap-4 min-[480px]:grid-cols-2">
        <NumberInput
          label="Touchline length (m)"
          value={draft.length ?? size.length}
          onValueChange={change("length")}
          onValueCommit={commit}
          min={LAW1.length[0]}
          max={LAW1.length[1]}
          step={snap}
        />
        <NumberInput
          label="Goal line length (m)"
          value={draft.width ?? size.width}
          onValueChange={change("width")}
          onValueCommit={commit}
          min={LAW1.width[0]}
          max={widthMax}
          step={snap}
        />
      </div>
      <p data-interaction-readout role="status" aria-live="polite" className="text-label">
        <span className="block font-mono text-body font-semibold tabular-nums text-ink">
          {sizeLabel(size)}
        </span>
        <span className="mt-1 flex flex-col gap-1">
          <Line ok={verdict.law1.allowed}>{law1Line(size)}</Line>
          <Line ok={verdict.international.allowed}>{internationalLine(size)}</Line>
          <Line ok={verdict.k17.matches}>{k17Line(size)}</Line>
        </span>
      </p>
    </div>
  );
}

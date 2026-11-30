// The once-only PFSA question on the map (D-26, 07-UI-SPEC "Placement map" 2): "Have you started any
// PFSA course beyond Level 1?" with one box per course, "None" and "Not sure". "Save answer" is the
// screen's one primary while the card shows; "Skip this question" is quiet. Both store the answer
// (a skip is stored as asked and skipped) and the card never shows again. Saving with nothing ticked
// says so in a plain line and stores nothing. A failed write keeps the ticks and says so. Nothing in
// the app changes because of the answer in this phase (07-CONTEXT D-26).
import { useMemo, useRef, useState } from "react";
import { SourceChip } from "../../content/mdx/SourceChip.tsx";
import {
  PFSA_EMPTY,
  PFSA_HELPER,
  PFSA_QUESTION,
  PFSA_SAVE,
  PFSA_SAVE_ERROR,
  PFSA_SAVED,
  PFSA_SKIP,
} from "../../placement/copy.ts";
import { EMPTY_SELECTION, type PfsaCourseLike, type PfsaSelection } from "../../placement/pfsa.ts";
import { savePfsa, skipPfsa } from "../../placement/store.ts";
import { Button } from "../../ui/Button.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { useHasToasts, useToast } from "../../ui/Toast.tsx";
import { PfsaCourses } from "./PfsaCourses.tsx";
import { StartScope } from "./StartScope.tsx";

export interface PfsaCardProps {
  courses: readonly PfsaCourseLike[];
  /** The registry id of the PFSA course list, cited by the helper line's chip. */
  source: string;
  /** Called after the answer or the skip is stored, so the map reads the row and drops the card. */
  onDone: () => void;
}

function PfsaCardView({
  courses,
  source,
  onDone,
  notify,
}: PfsaCardProps & { notify?: (title: string) => void }) {
  const [selection, setSelection] = useState<PfsaSelection>(EMPTY_SELECTION);
  const [line, setLine] = useState<"" | "empty" | "error">("");
  const [busy, setBusy] = useState(false);

  const change = (next: PfsaSelection) => {
    setSelection(next);
    setLine("");
  };

  // One save or skip at a time: a second press while one runs would store the skip over the answer
  // and call onDone twice (WR-B-04). A ref, because state is not updated until the next render.
  const inFlight = useRef(false);
  // One stable list, so the source scope and its chips do not rebuild on every render (IN-B-04).
  const citations = useMemo(() => [source], [source]);

  const save = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const result = await savePfsa(selection);
    inFlight.current = false;
    setBusy(false);
    if (result.ok) {
      notify?.(PFSA_SAVED);
      onDone();
      return;
    }
    setLine(result.reason === "empty" ? "empty" : "error");
  };

  const skip = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    const { ok } = await skipPfsa();
    inFlight.current = false;
    setBusy(false);
    if (ok) onDone();
    else setLine("error");
  };

  return (
    <section aria-label="PFSA course question" data-pfsa-card="" className="mt-6">
      <Surface level="panel" className="rounded-md p-4 min-[768px]:p-6">
        <StartScope citations={citations}>
          <PfsaCourses
            legend={PFSA_QUESTION}
            helper={
              <p className="text-ink-muted text-label">
                {PFSA_HELPER}
                <SourceChip cite={source} />
              </p>
            }
            courses={courses}
            selection={selection}
            onChange={change}
          />
        </StartScope>
        <div role="status" aria-live="polite" data-pfsa-line="" className="mt-2 text-label">
          {line === "empty" ? <p className="text-ink-muted">{PFSA_EMPTY}</p> : null}
        </div>
        {line === "error" ? (
          <p role="alert" data-pfsa-error="" className="mt-2 text-body text-danger">
            {PFSA_SAVE_ERROR}
          </p>
        ) : null}
        <div className="mt-4 flex flex-col gap-2 min-[480px]:flex-row">
          <Button
            variant="primary"
            data-primary=""
            loading={busy}
            onClick={save}
            className="w-full min-[480px]:w-auto"
          >
            {PFSA_SAVE}
          </Button>
          <Button
            variant="quiet"
            disabled={busy}
            onClick={skip}
            className="w-full min-[480px]:w-auto"
          >
            {PFSA_SKIP}
          </Button>
        </div>
      </Surface>
    </section>
  );
}

/** Saves with the app-wide toast "Answer saved." when there is one; a tree without a provider still saves. */
function SavingPfsaCard(props: PfsaCardProps) {
  const toast = useToast();
  return <PfsaCardView {...props} notify={(title) => toast.add({ title })} />;
}

export function PfsaCard(props: PfsaCardProps) {
  return useHasToasts() ? <SavingPfsaCard {...props} /> : <PfsaCardView {...props} />;
}

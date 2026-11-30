// `/start/placement/:partId` (07-UI-SPEC "Placement part", D-17 to D-19, D-23): six single-response
// questions, one at a time. A choice question lists three options, a rule and a fourth row "Not sure
// yet" of the same size and weight. Once an option is chosen the confidence row asks "How sure are
// you?"; tapping one commits the answer. "Not sure yet" commits at once. There is no "Check answer".
// After every commit the feedback panel takes focus (icon and words, the answer, where the learner
// meets it) and the one primary appears. No danger colour, timer, score or count is ever shown, and
// no review card is made (D-22): the answer goes to storage through src/placement/store.ts only.
// Leaving mid-part and coming back resumes at the next unanswered question (D-23); "Stop for now"
// is always in the header (D-27).
import {
  type KeyboardEvent,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import { Navigate, useLoaderData, useNavigate, useParams, useSearchParams } from "react-router";
import { describeGap } from "../../interactions/tap-pitch/grade.ts";
import type { PlacementCtx } from "../../interactions/tap-pitch/TapPitch.tsx";
import type { AnswerReport } from "../../interactions/types.ts";
import { AnswerKeySwatch, AnswerYoursSwatch } from "../../pitch/glyphs/AnswerGlyphs.tsx";
import type { Cell } from "../../placement/classify.ts";
import {
  HAS_PLACEMENT,
  meetInOf,
  type PlacementItem,
  partById,
  partNumber,
  type StartPart,
} from "../../placement/content.ts";
import {
  FINISH_THIS_PART,
  LOADING,
  NEXT_QUESTION,
  NOT_SURE_YET,
  PICKED_UP,
  partLabel,
  questionLine,
  SAVE_ERROR,
  STOP_FOR_NOW,
  TEXT_VERSION_NOTE,
  THE_ANSWER,
  YOUR_ANSWER,
} from "../../placement/copy.ts";
import { answeredCount, nextUnanswered, type PartId } from "../../placement/state.ts";
import {
  cellOfAnswer,
  finishPlacementPart,
  type PlacementAnswer,
  readPlacement,
  recordPlacementAnswer,
} from "../../placement/store.ts";
import type { PlacementValue } from "../../progress/schema.ts";
import { Button } from "../../ui/Button.tsx";
import { Link } from "../../ui/Link.tsx";
import {
  QuizOptionFace,
  type QuizOptionState,
  quizOptionClassName,
} from "../../ui/lesson/QuizOption.tsx";
import { Switch } from "../../ui/Switch.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { SHELL_MAIN } from "../tracks/layout.tsx";
import { type Confidence, ConfidenceRow } from "./ConfidenceRow.tsx";
import { PlacementFeedback } from "./PlacementFeedback.tsx";

const TapPitch = lazy(() => import("../../interactions/tap-pitch/TapPitch.tsx"));
const TapPitchFallback = lazy(() => import("../../interactions/tap-pitch/TapPitchFallback.tsx"));

const H2 =
  "break-words font-display text-heading [font-stretch:var(--font-display-stretch)] focus:outline-none";
const INTRO_PATH = "/start/placement";
const MAP_PATH = "/start/placement/map";

type ChoiceItem = Extract<PlacementItem, { type: "choice" }>;
type PitchItem = Extract<PlacementItem, { type: "tap-pitch" }>;

/** What the loader hands the page: the stored placement value, read before the first render. */
export interface PartData {
  value: PlacementValue;
}

/** Reads the placement row before the first render. Never rejects: a failed read is the empty value. */
export async function loader(): Promise<PartData> {
  return { value: await readPlacement() };
}

/** What the screen shows of a committed answer. */
interface Reveal {
  cell: Cell;
  /** The option the learner chose; null for "Not sure yet" and for a pitch item. */
  choiceId: string | null;
  notSureYet: boolean;
}

/** The reveal of an answer already stored (a part left after its last answer and opened again). */
function revealFromStored(entry: PlacementValue["latest"][string] | undefined): Reveal | null {
  if (entry === undefined) return null;
  return { cell: entry.cell, choiceId: entry.choiceId ?? null, notSureYet: entry.cell === "N" };
}

// ---- the choice list ------------------------------------------------------------------------------

/**
 * The two marks of a revealed row, at the row start with their words (ADR 0014). Each swatch sits
 * beside its words, so the span is its own legend (`data-legend`, which the review's
 * legend-present check looks for, 07-21).
 */
function RowMarks({ yours, answer }: { yours: boolean; answer: boolean }) {
  if (!yours && !answer) return null;
  return (
    <span className="flex shrink-0 flex-col gap-1" data-row-marks="" data-legend="row-marks">
      {yours ? (
        <span data-mark="yours" className="inline-flex items-center gap-1 text-label">
          <AnswerYoursSwatch />
          {YOUR_ANSWER}
        </span>
      ) : null}
      {answer ? (
        <span data-mark="answer" className="inline-flex items-center gap-1 text-label">
          <AnswerKeySwatch />
          {THE_ANSWER}
        </span>
      ) : null}
    </span>
  );
}

interface ChoiceListProps {
  item: ChoiceItem;
  labelledBy: string;
  selected: string | null;
  onSelect: (id: string) => void;
  onNotSure: () => void;
  reveal: Reveal | null;
  disabled: boolean;
}

/**
 * Three options, a 1 px rule and the fourth row "Not sure yet" in the same style. A radio group:
 * arrows move through all four rows. The three options are chosen as the arrows reach them; "Not
 * sure yet" only takes focus and commits when it is pressed, so passing over it never commits.
 */
function ChoiceList({
  item,
  labelledBy,
  selected,
  onSelect,
  onNotSure,
  reveal,
  disabled,
}: ChoiceListProps) {
  const rows = useRef<(HTMLButtonElement | null)[]>([]);
  const [tabStop, setTabStop] = useState(0);
  const last = item.options.length;
  const total = last + 1;
  const chosenIndex = reveal
    ? reveal.notSureYet
      ? last
      : item.options.findIndex((o) => o.id === reveal.choiceId)
    : -1;

  const moveTo = (index: number) => {
    const next = (index + total) % total;
    rows.current[next]?.focus();
    setTabStop(next);
    const option = item.options[next];
    if (option && !reveal) onSelect(option.id);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>, index: number) => {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      event.preventDefault();
      moveTo(index + 1);
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      event.preventDefault();
      moveTo(index - 1);
    }
  };

  const rowProps = (index: number) => {
    const option = item.options[index];
    const checked = reveal ? index === chosenIndex : option !== undefined && option.id === selected;
    const stop = reveal
      ? index === Math.max(chosenIndex, 0)
      : selected !== null
        ? option?.id === selected
        : index === tabStop;
    return {
      ref: (el: HTMLButtonElement | null) => {
        rows.current[index] = el;
      },
      type: "button" as const,
      role: "radio" as const,
      "aria-checked": checked,
      tabIndex: stop ? 0 : -1,
      disabled: disabled && !reveal ? true : undefined,
      "aria-disabled": reveal ? true : undefined,
      onFocus: () => setTabStop(index),
      onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) =>
        onKeyDown(event as unknown as KeyboardEvent<HTMLDivElement>, index),
      checked,
    };
  };

  const face = (label: string, index: number, checked: boolean) => {
    if (!reveal) {
      const look: QuizOptionState = checked ? "selected" : "idle";
      return <QuizOptionFace label={label} state={look} />;
    }
    const yours = checked;
    const answer = item.options[index]?.id === item.answer;
    return (
      <>
        <RowMarks yours={yours} answer={answer} />
        <span className="min-w-0 break-words">{label}</span>
      </>
    );
  };

  const rowClass = (checked: boolean) =>
    quizOptionClassName(checked ? "selected" : "idle", reveal ? "cursor-default" : undefined);

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-readonly={reveal ? true : undefined}
      data-choice-list=""
      className="flex flex-col gap-2"
    >
      {item.options.map((option, index) => {
        const { checked, ...props } = rowProps(index);
        return (
          <button
            key={option.id}
            data-quiz-option={option.id}
            {...props}
            onClick={reveal ? undefined : () => onSelect(option.id)}
            className={rowClass(checked)}
          >
            {face(option.label, index, checked)}
          </button>
        );
      })}
      <hr className="border-control-border border-t" />
      {(() => {
        const { checked, ...props } = rowProps(last);
        return (
          <button
            data-not-sure=""
            {...props}
            onClick={reveal ? undefined : onNotSure}
            className={rowClass(checked)}
          >
            {reveal ? (
              <>
                <RowMarks yours={checked} answer={false} />
                <span>{NOT_SURE_YET}</span>
              </>
            ) : (
              <QuizOptionFace label={NOT_SURE_YET} state="idle" />
            )}
          </button>
        );
      })()}
    </div>
  );
}

// ---- the page -------------------------------------------------------------------------------------

interface PartViewProps {
  part: StartPart;
  number: number;
  initial: PlacementValue;
}

function PartView({ part, number, initial }: PartViewProps) {
  const navigate = useNavigate();
  const [search] = useSearchParams();
  const h1 = useRef<HTMLHeadingElement>(null);
  const questionRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const questionId = useId();
  usePageTitle(partLabel(number, part.title), { heading: h1 });

  const items = part.items;
  const total = items.length;
  const partItems = useMemo(() => ({ id: part.id as PartId, items }), [part.id, items]);
  const [index, setIndex] = useState(() => nextUnanswered(initial, partItems) ?? total - 1);
  // Every question answered but the part not closed: the last answer shows again, with its feedback.
  const [reveal, setReveal] = useState<Reveal | null>(() =>
    nextUnanswered(initial, partItems) === null
      ? revealFromStored(initial.latest[items[total - 1]?.id ?? ""])
      : null,
  );
  const [resumed, setResumed] = useState(
    () => answeredCount(initial, partItems) > 0 && initial.parts[part.id]?.status !== "finished",
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [textVersion, setTextVersion] = useState(() => search.get("fallback") === "1");
  const startedAt = useRef(performance.now());
  const pendingConfidence = useRef<Confidence | null>(null);
  const moved = useRef(false);
  const visit = useRef(new Map<string, unknown>());

  const item = items[index];

  // Focus: the question heading after "Next question", the feedback panel after a commit.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the heading takes focus when the question changes
  useEffect(() => {
    if (moved.current) questionRef.current?.focus({ preventScroll: true });
  }, [index]);
  useEffect(() => {
    if (reveal) panelRef.current?.focus({ preventScroll: true });
  }, [reveal]);

  if (!item) return null;

  /** Store one answer. A refusal keeps the choice on screen and shows the save error. */
  async function persist(answer: Omit<PlacementAnswer, "partId" | "itemId" | "concept">) {
    if (!item) return false;
    setBusy(true);
    const { ok } = await recordPlacementAnswer({
      partId: part.id as PartId,
      itemId: item.id,
      concept: item.concept,
      ...answer,
    });
    setBusy(false);
    if (!ok) {
      setSaveError(true);
      return false;
    }
    setSaveError(false);
    setResumed(false);
    return true;
  }

  async function commitChoice(confidence: Confidence | null, notSureYet: boolean) {
    if (busy || reveal || !item || item.type !== "choice") return;
    const choice = notSureYet ? null : selected;
    if (!notSureYet && choice === null) return;
    const answer: Omit<PlacementAnswer, "partId" | "itemId" | "concept"> = {
      ...(choice === null ? {} : { choiceId: choice }),
      correct: !notSureYet && choice === item.answer,
      confidence: notSureYet ? null : confidence,
      notSureYet,
      ms: performance.now() - startedAt.current,
    };
    if (await persist(answer)) {
      setReveal({
        cell: cellOfAnswer({
          ...answer,
          partId: part.id as PartId,
          itemId: item.id,
          concept: item.concept,
        }),
        choiceId: choice,
        notSureYet,
      });
    }
  }

  /** A pitch question reports once, on its first check or on "Not sure yet". */
  async function commitPitch(report: AnswerReport) {
    if (item?.type !== "tap-pitch") return;
    const notSureYet = report.shown === true;
    const confidence = notSureYet ? null : pendingConfidence.current;
    const answer: Omit<PlacementAnswer, "partId" | "itemId" | "concept"> = {
      correct: !notSureYet && report.correct,
      confidence,
      notSureYet,
      ms: report.ms,
    };
    if (await persist(answer)) {
      setReveal({
        cell: cellOfAnswer({
          ...answer,
          partId: part.id as PartId,
          itemId: item.id,
          concept: item.concept,
        }),
        choiceId: null,
        notSureYet,
      });
    }
  }

  function next() {
    moved.current = true;
    startedAt.current = performance.now();
    pendingConfidence.current = null;
    setReveal(null);
    setSelected(null);
    setSaveError(false);
    setResumed(false);
    setIndex((i) => i + 1);
  }

  async function finish() {
    if (busy) return;
    setBusy(true);
    const { ok } = await finishPlacementPart(part.id as PartId);
    setBusy(false);
    if (!ok) {
      setSaveError(true);
      return;
    }
    navigate(MAP_PATH, { state: { partDone: number } });
  }

  const lastQuestion = index === total - 1;

  /** The pitch controls under the board: confidence once a spot is placed, "Not sure yet", the feedback. */
  const pitchSlot =
    (pitch: PitchItem) =>
    (ctx: PlacementCtx): ReactNode => (
      <div className="flex flex-col gap-4">
        {ctx.checked ? (
          <>
            {reveal ? (
              <PlacementFeedback
                cell={reveal.cell}
                answer={pitch.explanation}
                gap={ctx.result ? describeGap(ctx.result, pitch) : null}
                meetIn={meetInOf(pitch.concept)}
                panelRef={panelRef}
              />
            ) : null}
            {!reveal && saveError ? (
              <p data-save-error="" role="status" className="text-danger text-label">
                {SAVE_ERROR}
              </p>
            ) : null}
          </>
        ) : (
          <>
            {ctx.placed ? (
              <ConfidenceRow
                busy={busy}
                error={saveError}
                onPick={(confidence) => {
                  pendingConfidence.current = confidence;
                  ctx.commit();
                }}
              />
            ) : null}
            <div>
              <Button
                variant="quiet"
                data-not-sure=""
                disabled={busy}
                onClick={() => {
                  pendingConfidence.current = null;
                  ctx.skip();
                }}
              >
                {NOT_SURE_YET}
              </Button>
            </div>
          </>
        )}
      </div>
    );

  const Pitch = textVersion ? TapPitchFallback : TapPitch;

  return (
    <>
      <AppBar />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="mx-auto max-w-180">
          <div className="flex items-center justify-between gap-4">
            <h1
              ref={h1}
              tabIndex={-1}
              data-placement-position=""
              className="min-w-0 break-words text-label focus:outline-none"
            >
              {questionLine(number, part.title, index + 1)}
            </h1>
            <Link
              variant="standalone"
              href={INTRO_PATH}
              onClick={inAppClick(navigate, INTRO_PATH)}
              className="shrink-0"
            >
              {STOP_FOR_NOW}
            </Link>
          </div>
          <div role="status" className="text-ink-muted text-label">
            {resumed ? <p className="mt-2">{PICKED_UP}</p> : null}
          </div>

          <h2
            ref={questionRef}
            id={questionId}
            tabIndex={-1}
            data-placement-question=""
            className={`mt-6 ${H2}`}
          >
            {item.question}
          </h2>

          {item.type === "choice" ? (
            <div className="mt-4 flex flex-col gap-6">
              <ChoiceList
                key={item.id}
                item={item}
                labelledBy={questionId}
                selected={selected}
                onSelect={(id) => {
                  setSelected(id);
                  setSaveError(false);
                }}
                onNotSure={() => void commitChoice(null, true)}
                reveal={reveal}
                disabled={busy}
              />
              {!reveal && selected !== null ? (
                <ConfidenceRow
                  busy={busy}
                  error={saveError}
                  onPick={(confidence) => void commitChoice(confidence, false)}
                />
              ) : null}
              {!reveal && selected === null && saveError ? (
                <p data-save-error="" role="status" className="text-danger text-label">
                  {SAVE_ERROR}
                </p>
              ) : null}
              {reveal ? (
                <PlacementFeedback
                  cell={reveal.cell}
                  answer={item.explanation}
                  meetIn={meetInOf(item.concept)}
                  panelRef={panelRef}
                />
              ) : null}
            </div>
          ) : (
            <div className="mt-4 flex flex-col gap-4">
              <div className="flex justify-end">
                <Switch
                  label={TEXT_VERSION_NOTE}
                  checked={textVersion}
                  onCheckedChange={setTextVersion}
                />
              </div>
              <Suspense
                fallback={
                  <p role="status" className="text-body">
                    {LOADING}
                  </p>
                }
              >
                <Pitch
                  key={`${item.id}-${textVersion ? "text" : "pitch"}`}
                  props={{ itemId: item.id }}
                  stepId={item.id}
                  quiz={[item]}
                  steps={[]}
                  headingId={questionId}
                  visit={visit.current}
                  mode="placement"
                  onDone={() => undefined}
                  onAnswer={(report) => void commitPitch(report)}
                  placement={pitchSlot(item)}
                />
              </Suspense>
            </div>
          )}

          {reveal ? (
            <div className="mt-6">
              {saveError ? (
                <p data-save-error="" role="status" className="mb-2 text-danger text-label">
                  {SAVE_ERROR}
                </p>
              ) : null}
              <Button
                variant="primary"
                data-primary=""
                disabled={busy}
                onClick={lastQuestion ? () => void finish() : next}
                className="w-full min-[480px]:w-auto"
              >
                {lastQuestion ? FINISH_THIS_PART : NEXT_QUESTION}
              </Button>
            </div>
          ) : null}
        </div>
      </main>
      <ShellFooter />
    </>
  );
}

export default function PlacementPartPage() {
  const data = useLoaderData() as PartData;
  const part = partById(useParams().partId);
  // A build with no placement questions, or an id the build does not know (T-07-10): back to the intro.
  if (!HAS_PLACEMENT) return <Navigate to={INTRO_PATH} replace />;
  if (!part) return <Navigate to={INTRO_PATH} replace state={{ unknownPart: true }} />;
  return <PartView key={part.id} part={part} number={partNumber(part.id)} initial={data.value} />;
}

// `/watch-gym/own-clip` (08-18, UI-SPEC "Your own clip" practice, E13, D-30): a free practice page on a
// short clip the learner owns. Before a file is chosen the page shows only "Open a clip file" and the
// line that the file stays on this computer. After a file it shows the player layout of a mission: a
// Select "Question" from the generic Level 1 bank, the clip in a native <video> under the Phase 3
// playback bar, and the pitch panel. There is no answer key: the primary reads "See how to check it",
// and the reveal shows only "Your answer" and the check-it-yourself line. The file is opened by object
// URL, never uploaded, copied or stored; one ungraded `watch-gym` attempt with clipId `own-clip` and no
// `errorM` is written per check.
import { useCallback, useEffect, useRef, useState } from "react";
import { useAnswerTimer } from "../../interactions/answerTimer.ts";
import { now as clockNow } from "../../progress/clock.ts";
import { Button } from "../../ui/Button.tsx";
import { Select } from "../../ui/Select.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { Breadcrumb } from "../../ui/shell/Breadcrumb.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { ClipStage } from "../../watch-gym/ClipStage.tsx";
import { OWN_CLIP_ID } from "../../watch-gym/ids.ts";
import {
  LOCAL_ERROR,
  type LocalClip,
  LocalClipPicker,
  OPEN_CLIP_FILE,
  STAYS_HERE,
  useLocalFile,
} from "../../watch-gym/LocalClipPicker.tsx";
import type { PanelAnswer } from "../../watch-gym/PitchPanel.tsx";
import { PitchPanel } from "../../watch-gym/PitchPanel.tsx";
import {
  CHECK_YOURSELF,
  findOwnQuestion,
  OWN_CLIP_QUESTIONS,
  ownClipQuestion,
} from "../../watch-gym/questionBank.ts";
import { recordWatchGymAttempt, SAVE_FAILED } from "../../watch-gym/record.ts";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";

export const OWN_CLIP_TITLE = "Practise with your own clip";
export const OWN_CLIP_BODY =
  "Open a short clip from your computer. Pick a question, watch, and answer on the pitch. There is no answer key, so you check it yourself.";
export const SEE_HOW_TO_CHECK = "See how to check it";
const WATCH_AGAIN = "Watch it again";

const QUESTION_OPTIONS = OWN_CLIP_QUESTIONS.map((q) => ({ value: q.id, label: q.label }));
const GRID =
  "grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:grid-cols-[minmax(0,1fr)_400px] lg:grid-rows-[auto_1fr] lg:gap-8";

/** The panel and the reveal of one question; it is keyed by the question, so a new one starts clean. */
function OwnClipQuestionPanel({
  questionId,
  started,
  onChecked,
  onReplay,
}: {
  questionId: string;
  started: boolean;
  onChecked: () => void;
  onReplay: () => void;
}) {
  const question = ownClipQuestion(findOwnQuestion(questionId));
  const [checked, setChecked] = useState<PanelAnswer | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const elapsed = useAnswerTimer();
  const reveal = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!checked) return;
    reveal.current?.focus();
    onChecked();
  }, [checked, onChecked]);

  const check = (answer: PanelAnswer) => {
    if (checked) return;
    setChecked(answer);
    // Ungraded: the attempt maps to one row with `correct: false` and no `errorM`, whatever the pick.
    void recordWatchGymAttempt(
      { id: OWN_CLIP_ID, concepts: [] },
      question,
      { kind: "shown" },
      { ms: elapsed(), at: clockNow() },
    ).then((saved) => setSaveFailed(!saved));
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PitchPanel
        question={question}
        scene={null}
        started={started}
        checked={checked}
        onCheck={check}
        onShow={() => {}}
        checkLabel={SEE_HOW_TO_CHECK}
        ungraded
      />
      {checked ? (
        <section
          ref={reveal}
          tabIndex={-1}
          aria-label="Check it yourself"
          data-own-reveal=""
          className="focus:outline-none"
        >
          <Surface level="panel" className="rounded-md px-4 py-4 md:px-6">
            <p className="max-w-prose text-body">{CHECK_YOURSELF}</p>
          </Surface>
        </section>
      ) : null}
      {saveFailed ? (
        <p data-save-error="" className="text-danger text-label">
          {SAVE_FAILED}
        </p>
      ) : null}
      {checked ? (
        <div data-after-reveal="own-clip" className="flex">
          <Button variant="quiet" onClick={onReplay}>
            {WATCH_AGAIN}
          </Button>
        </div>
      ) : null}
      <p data-reveal-live="" aria-live="polite" className="sr-only">
        {checked ? CHECK_YOURSELF : ""}
      </p>
    </div>
  );
}

/** The player layout once a file is chosen: the question, the clip and the panel. */
function OwnClipPlayer({ local, onLocalError }: { local: LocalClip; onLocalError: () => void }) {
  const [questionId, setQuestionId] = useState(OWN_CLIP_QUESTIONS[0]?.id ?? "");
  const [started, setStarted] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [replay, setReplay] = useState(0);
  const onStart = useCallback(() => setStarted(true), []);
  const onChecked = useCallback(() => setRevealed(true), []);
  const onReplay = useCallback(() => setReplay((n) => n + 1), []);
  const question = findOwnQuestion(questionId);

  return (
    <div data-own-clip-player="" className={GRID}>
      <div className="md:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-1">
        <Surface level="panel" className="rounded-md px-4 py-4 md:px-6">
          <div data-own-question-card="" className="flex min-w-0 flex-col gap-4">
            <Select
              label="Question"
              options={QUESTION_OPTIONS}
              value={question.id}
              onValueChange={(value) => {
                setQuestionId(value);
                setRevealed(false);
              }}
            />
            <h2
              data-mission-question=""
              className="max-w-prose font-display text-heading [font-stretch:var(--font-display-stretch)]"
            >
              {question.prompt}
            </h2>
          </div>
        </Surface>
      </div>
      <div className="min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1">
        <ClipStage
          clip={null}
          local={local}
          onStart={onStart}
          onLocalError={onLocalError}
          replay={replay}
          revealed={revealed}
        />
      </div>
      <div className="min-w-0 lg:col-start-2 lg:row-start-2">
        <OwnClipQuestionPanel
          key={question.id}
          questionId={question.id}
          started={started}
          onChecked={onChecked}
          onReplay={onReplay}
        />
      </div>
    </div>
  );
}

export default function OwnClipPage() {
  const heading = useRef<HTMLHeadingElement>(null);
  usePageTitle(OWN_CLIP_TITLE, { heading });
  const { local, choose, clear } = useLocalFile();
  const [failed, setFailed] = useState(false);
  const onFile = useCallback(
    (file: File) => {
      setFailed(false);
      choose(file);
    },
    [choose],
  );
  const onLocalError = useCallback(() => {
    clear();
    setFailed(true);
  }, [clear]);

  return (
    <>
      <AppBar current="watch-gym" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="mx-auto w-full max-w-180">
          <Breadcrumb
            className="mb-4"
            items={[{ label: "Watch Gym", href: "/watch-gym" }, { label: OWN_CLIP_TITLE }]}
          />
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            {OWN_CLIP_TITLE}
          </h1>
          <p className="mt-2 text-body">{OWN_CLIP_BODY}</p>
          {local ? (
            <p
              data-local-playing=""
              className="mt-6 text-label text-ink-muted [overflow-wrap:anywhere]"
            >
              {`Playing your file: ${local.name}.`}
            </p>
          ) : (
            <div data-own-clip-empty="" className="mt-6 flex min-w-0 flex-col items-start gap-2">
              <LocalClipPicker label={OPEN_CLIP_FILE} onFile={onFile} />
              <p className="text-label text-ink-muted">{STAYS_HERE}</p>
              {failed ? (
                <p role="alert" data-local-error="" className="text-danger text-label">
                  {LOCAL_ERROR}
                </p>
              ) : null}
            </div>
          )}
        </div>
        {local ? (
          <div className="mt-6">
            <OwnClipPlayer local={local} onLocalError={onLocalError} />
          </div>
        ) : null}
      </main>
      <ShellFooter />
    </>
  );
}

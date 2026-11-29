// The goals page `/goals` (07-UI-SPEC "Goals", D-28..D-30, T0-03): a target role and an optional second
// role, why it matters, an optional study plan and the PFSA answer, one calm column with no primary
// button. Every field saves on change (text on blur or after 600 ms of quiet) and "Saved on this
// computer." shows at most once per visit. Nothing here is required, dated or counted, and nothing
// elsewhere asks the learner to fill it in. Text is shown only as React text and never leaves the
// device (T-07-31, T-07-33). The target role is the one the Role Map marks and opens first.
import { type ReactNode, useEffect, useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { SourceChip } from "../../content/mdx/SourceChip.tsx";
import { PFSA } from "../../placement/content.ts";
import { PFSA_HELPER, PFSA_QUESTION, PFSA_SAVE_ERROR } from "../../placement/copy.ts";
import {
  fromAnswer,
  isEmpty,
  type PfsaCourseLike,
  type PfsaSelection,
} from "../../placement/pfsa.ts";
import { readPlacement, savePfsa } from "../../placement/store.ts";
import { readGoals, writeGoals } from "../../progress/goals.ts";
import { ROLES } from "../../roles/content.ts";
import { INPUT_CLASS } from "../../ui/Field.tsx";
import { CrossIcon } from "../../ui/icons/index.tsx";
import { Link } from "../../ui/Link.tsx";
import { Select } from "../../ui/Select.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { useHasToasts, useToast } from "../../ui/Toast.tsx";
import { PfsaCourses } from "../start/PfsaCourses.tsx";
import { StartScope } from "../start/StartScope.tsx";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";
import { useAutosave } from "./autosave.ts";
import {
  charactersLeft,
  GOALS_INTRO,
  GOALS_TITLE,
  LOADING,
  NO_SECOND,
  NOT_CHOSEN,
  OPEN_ROLE_MAP,
  PFSA_EMPTY_HERE,
  PFSA_HEADING,
  PFSA_NOT_ANSWERED,
  ROLE_HEADING,
  SAVE_ERROR,
  SAVED_TOAST,
  SECOND_LABEL,
  TARGET_LABEL,
  TARGET_NOTE,
  WHY_COUNTER_FROM,
  WHY_HEADING,
  WHY_LABEL,
  WHY_MAX,
} from "./copy.ts";
import { IF_THEN_SOURCES, IfThenPlan } from "./IfThenPlan.tsx";
import {
  EMPTY_FORM,
  flatOptions,
  formOf,
  type GoalsForm,
  goalsOf,
  NONE,
  roleGroups,
  whyLeft,
  withPrimary,
} from "./model.ts";

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";
const SECTION = "flex flex-col gap-4 border-control-border border-t pt-8";

function ErrorLine({ children, which }: { children: ReactNode; which: "goals" | "pfsa" }) {
  return (
    <p
      role="alert"
      data-error={which}
      className="flex items-start gap-1 text-body text-danger [&_svg]:mt-1 [&_svg]:shrink-0"
    >
      <CrossIcon className="size-4" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

interface GoalsViewProps {
  /** Shows the one confirmation toast; absent in a tree without a toast provider. */
  notify?: (title: string) => void;
}

function GoalsView({ notify }: GoalsViewProps) {
  const navigate = useNavigate();
  const h1 = useRef<HTMLHeadingElement>(null);
  const whyId = useId();
  const counterId = useId();
  usePageTitle(GOALS_TITLE, { heading: h1 });

  const [form, setForm] = useState<GoalsForm>(EMPTY_FORM);
  const formRef = useRef<GoalsForm>(EMPTY_FORM);
  const [loaded, setLoaded] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [selection, setSelection] = useState<PfsaSelection>({
    courses: [],
    none: false,
    unsure: false,
  });
  const [answered, setAnswered] = useState(false);
  const [pfsaLine, setPfsaLine] = useState<"" | "empty" | "error">("");
  const toasted = useRef(false);
  const pfsaChain = useRef<Promise<unknown>>(Promise.resolve());

  const confirm = () => {
    if (toasted.current) return;
    toasted.current = true;
    notify?.(SAVED_TOAST);
  };

  const autosave = useAutosave({
    save: () => writeGoals(goalsOf(formRef.current)),
    onSaved: () => {
      setSaveError(false);
      confirm();
    },
    onError: () => setSaveError(true),
  });

  useEffect(() => {
    let live = true;
    void Promise.all([readGoals(), readPlacement()]).then(([goals, placement]) => {
      if (!live) return;
      const next = formOf(goals, ROLES);
      formRef.current = next;
      setForm(next);
      setSelection(fromAnswer(placement.pfsa, PFSA?.courses ?? []));
      setAnswered(placement.pfsa !== undefined && placement.pfsa.skipped !== true);
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, []);

  const update = (next: GoalsForm) => {
    formRef.current = next;
    setForm(next);
  };

  const primaryGroups = useMemo(() => roleGroups(ROLES, NOT_CHOSEN), []);
  const secondGroups = useMemo(
    () => roleGroups(ROLES, NO_SECOND, form.primary || undefined),
    [form.primary],
  );

  const left = whyLeft(form.why, WHY_COUNTER_FROM);
  const citations = useMemo(
    () => (PFSA ? [...IF_THEN_SOURCES, PFSA.source] : [...IF_THEN_SOURCES]),
    [],
  );

  const changePfsa = (next: PfsaSelection) => {
    setSelection(next);
    if (isEmpty(next)) {
      setPfsaLine("empty");
      return;
    }
    setPfsaLine("");
    pfsaChain.current = pfsaChain.current.then(async () => {
      const result = await savePfsa(next);
      if (result.ok) {
        setAnswered(true);
        confirm();
      } else {
        setPfsaLine("error");
      }
    });
  };

  const courses: readonly PfsaCourseLike[] = PFSA?.courses ?? [];

  return (
    <>
      <AppBar />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <StartScope citations={citations}>
          <div className="flex max-w-180 flex-col gap-8">
            <div className="flex flex-col gap-2">
              <h1 ref={h1} tabIndex={-1} className={SHELL_H1}>
                {GOALS_TITLE}
              </h1>
              <p className="text-ink-muted text-label">{GOALS_INTRO}</p>
              <div role="status" data-goals-status="" className="text-ink-muted text-label">
                {loaded ? null : <p data-goals-loading="">{LOADING}</p>}
              </div>
              {saveError ? <ErrorLine which="goals">{SAVE_ERROR}</ErrorLine> : null}
            </div>

            <section aria-labelledby="goals-role" data-goals-section="role" className={SECTION}>
              <h2 id="goals-role" className={H2}>
                {ROLE_HEADING}
              </h2>
              <div data-goals-field="primary">
                <Select
                  label={TARGET_LABEL}
                  options={flatOptions(primaryGroups)}
                  groups={primaryGroups}
                  value={form.primary === "" ? NONE : form.primary}
                  onValueChange={(next) => {
                    update(withPrimary(formRef.current, next === NONE ? "" : next));
                    autosave.now();
                  }}
                  disabled={!loaded}
                />
              </div>
              <div data-goals-field="second">
                <Select
                  label={SECOND_LABEL}
                  options={flatOptions(secondGroups)}
                  groups={secondGroups}
                  value={form.second === "" ? NONE : form.second}
                  onValueChange={(next) => {
                    update({ ...formRef.current, second: next === NONE ? "" : next });
                    autosave.now();
                  }}
                  disabled={!loaded}
                />
              </div>
              <p className="text-ink-muted text-label">{TARGET_NOTE}</p>
              <div>
                <Link variant="standalone" href="/roles" onClick={inAppClick(navigate, "/roles")}>
                  {OPEN_ROLE_MAP}
                </Link>
              </div>
            </section>

            <section aria-labelledby="goals-why" data-goals-section="why" className={SECTION}>
              <h2 id="goals-why" className={H2}>
                {WHY_HEADING}
              </h2>
              <div className="flex flex-col items-start gap-1">
                <label htmlFor={whyId} className="font-semibold text-label text-ink">
                  {WHY_LABEL}
                </label>
                <textarea
                  id={whyId}
                  data-goals-why=""
                  rows={4}
                  maxLength={WHY_MAX}
                  value={form.why}
                  disabled={!loaded}
                  aria-describedby={counterId}
                  onChange={(event) => {
                    update({ ...formRef.current, why: event.target.value });
                    autosave.type();
                  }}
                  onBlur={() => autosave.flush()}
                  className={`${INPUT_CLASS} resize-y py-2`}
                />
                <p
                  id={counterId}
                  role="status"
                  aria-live="polite"
                  data-goals-counter=""
                  className="text-ink-muted text-label"
                >
                  {left === null ? null : charactersLeft(left)}
                </p>
              </div>
            </section>

            <IfThenPlan
              when={form.when}
              action={form.action}
              disabled={!loaded}
              onWhenChange={(when) => {
                update({ ...formRef.current, when });
                autosave.type();
              }}
              onWhenBlur={() => autosave.flush()}
              onActionChange={(action) => {
                update({ ...formRef.current, action });
                autosave.now();
              }}
            />

            {PFSA !== null ? (
              <section aria-labelledby="goals-pfsa" data-goals-section="pfsa" className={SECTION}>
                <h2 id="goals-pfsa" className={H2}>
                  {PFSA_HEADING}
                </h2>
                {loaded ? (
                  <>
                    {answered ? null : (
                      <p data-pfsa-not-answered="" className="text-ink-muted text-label">
                        {PFSA_NOT_ANSWERED}
                      </p>
                    )}
                    <PfsaCourses
                      legend={PFSA_QUESTION}
                      helper={
                        <p className="text-ink-muted text-label">
                          {PFSA_HELPER}
                          <SourceChip cite={PFSA.source} />
                        </p>
                      }
                      courses={courses}
                      selection={selection}
                      onChange={changePfsa}
                    />
                    <div role="status" aria-live="polite" className="text-ink-muted text-label">
                      {pfsaLine === "empty" ? <p data-pfsa-empty="">{PFSA_EMPTY_HERE}</p> : null}
                    </div>
                    {pfsaLine === "error" ? (
                      <ErrorLine which="pfsa">{PFSA_SAVE_ERROR}</ErrorLine>
                    ) : null}
                  </>
                ) : null}
              </section>
            ) : null}
          </div>
        </StartScope>
      </main>
    </>
  );
}

/** Saves with the app-wide toast when there is one; a tree without a provider still saves. */
function SavingGoalsPage() {
  const toast = useToast();
  return <GoalsView notify={(title) => toast.add({ title })} />;
}

export default function GoalsPage() {
  return useHasToasts() ? <SavingGoalsPage /> : <GoalsView />;
}

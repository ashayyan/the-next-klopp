// The interaction slot (05-UI-SPEC "Interaction slot"): a group named by the step heading, holding
// the registered interaction of the step. When the registry entry has a separate text version, a
// "Text version" switch comes first in the slot; `?fallback=1` turns it on, and its state lives for
// the lesson visit only. While the lazy component loads, a status line reads "Loading the activity…".
// A component that throws shows a danger panel in the slot and marks the step done, so the step CTA
// appears and the learner is never stuck. In the dev build an unknown id or invalid props show a
// notice; the validator blocks both from shipping.
import { Component, type ReactNode, Suspense, useState } from "react";
import { INTERACTIONS, type InteractionEntry } from "../../interactions/registry.ts";
import { firstIssue } from "../../interactions/schemas.ts";
import type { AnswerReport } from "../../interactions/types.ts";
import type { LessonStep, QuizItem } from "../../schemas/lesson.ts";
import { Switch } from "../../ui/Switch.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";

export const TEXT_VERSION = "Text version";
export const LOADING_ACTIVITY = "Loading the activity…";
export const ACTIVITY_ERROR_HEADING = "This activity didn’t load";
export const ACTIVITY_ERROR_BODY =
  "Reload the page. If it fails again, switch on Text version to carry on with the same task.";
/** Key of the switch state in the lesson-visit memory, so it holds from screen to screen. */
export const TEXT_VERSION_KEY = "slot:text-version";

export function unknownInteractionNotice(id: string): string {
  return `No interaction called “${id}” is registered. Add it to src/interactions/registry.ts or fix the id in lesson.json.`;
}

export function invalidPropsNotice(id: string, issue: string): string {
  return `The settings for “${id}” don’t match its schema: ${issue}. Run npm run validate for the full list.`;
}

export type InteractionProblem = { kind: "unknown" } | { kind: "props"; issue: string };

/** Why a step's interaction cannot render, or null when it can. */
export function interactionProblem(
  interaction: { id: string; props: Record<string, unknown> },
  entries: readonly InteractionEntry[] = INTERACTIONS,
): InteractionProblem | null {
  const entry = entries.find((e) => e.id === interaction.id);
  if (!entry) return { kind: "unknown" };
  const parsed = entry.props.safeParse(interaction.props);
  return parsed.success ? null : { kind: "props", issue: firstIssue(parsed.error) };
}

function ActivityError() {
  return <StatusPanel tone="danger" heading={ACTIVITY_ERROR_HEADING} body={ACTIVITY_ERROR_BODY} />;
}

interface BoundaryProps {
  /** Called once when the interaction throws: the frame marks the step done. */
  onError: () => void;
  children: ReactNode;
}

/** Catches a thrown interaction (render error or failed chunk) and shows the fixed panel. */
export class SlotErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(_error: unknown): void {
    this.props.onError();
  }

  render(): ReactNode {
    return this.state.failed ? <ActivityError /> : this.props.children;
  }
}

export interface InteractionSlotProps {
  interaction: { id: string; props: Record<string, unknown> };
  stepId: string;
  headingId: string;
  quiz: readonly QuizItem[];
  steps: readonly LessonStep[];
  /** `?fallback=1`: open the text version. */
  forceFallback: boolean;
  onDone: () => void;
  /** An answering interaction reports its first check here (the frame stores it). */
  onAnswer?: (report: AnswerReport) => void;
  /** "review" renders the review-card look of the interaction (06-12). */
  mode?: "lesson" | "review";
  visit: Map<string, unknown>;
  /** The registry to look the id up in; tests pass their own. */
  entries?: readonly InteractionEntry[];
  className?: string;
}

export function InteractionSlot({
  interaction,
  stepId,
  headingId,
  quiz,
  steps,
  forceFallback,
  onDone,
  onAnswer,
  mode,
  visit,
  entries = INTERACTIONS,
  className,
}: InteractionSlotProps) {
  const [textVersion, setTextVersion] = useState(
    () => forceFallback || visit.get(TEXT_VERSION_KEY) === true,
  );
  const entry = entries.find((e) => e.id === interaction.id);
  const parsed = entry?.props.safeParse(interaction.props);

  let body: ReactNode;
  let hasFallback = false;
  if (!entry || !parsed) {
    body = import.meta.env.DEV ? (
      <p role="status" data-interaction-notice className="text-label">
        {unknownInteractionNotice(interaction.id)}
      </p>
    ) : (
      <ActivityError />
    );
  } else if (!parsed.success) {
    body = import.meta.env.DEV ? (
      <p role="status" data-interaction-notice className="text-label">
        {invalidPropsNotice(entry.id, firstIssue(parsed.error))}
      </p>
    ) : (
      <ActivityError />
    );
  } else {
    hasFallback = entry.fallback !== "same";
    const Interaction =
      hasFallback && textVersion
        ? (entry.fallback as InteractionEntry["component"])
        : entry.component;
    body = (
      // Keyed by version, so switching to the text version after an error tries again.
      <SlotErrorBoundary key={textVersion ? "text" : "main"} onError={onDone}>
        <Suspense
          fallback={
            <p role="status" data-activity-loading className="text-body">
              {LOADING_ACTIVITY}
            </p>
          }
        >
          <Interaction
            props={parsed.data as never}
            stepId={stepId}
            quiz={quiz}
            steps={steps}
            onDone={onDone}
            onAnswer={onAnswer}
            mode={mode}
            headingId={headingId}
            visit={visit}
          />
        </Suspense>
      </SlotErrorBoundary>
    );
  }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset needs a legend; the step h2 names the group (05-UI-SPEC)
    <div
      data-interaction={interaction.id}
      role="group"
      aria-labelledby={headingId}
      className={`flex w-full min-w-0 flex-col gap-4${className ? ` ${className}` : ""}`}
    >
      {hasFallback ? (
        <div className="flex justify-end">
          <Switch
            label={TEXT_VERSION}
            checked={textVersion}
            onCheckedChange={(next) => {
              visit.set(TEXT_VERSION_KEY, next);
              setTextVersion(next);
            }}
          />
        </div>
      ) : null}
      {body}
    </div>
  );
}

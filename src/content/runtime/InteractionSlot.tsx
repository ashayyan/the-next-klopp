// The interaction slot (05-UI-SPEC "Interaction slot"): a group named by the step heading, holding
// the registered interaction of the step. When the registry entry has a separate text version, a
// "Text version" switch comes first in the slot; `?fallback=1` turns it on, and its state lives for
// the lesson visit only. While the lazy component loads, a status line reads "Loading the activity…".
import { Suspense, useState } from "react";
import { findInteraction } from "../../interactions/registry.ts";
import type { QuizItem } from "../../schemas/lesson.ts";
import { Switch } from "../../ui/Switch.tsx";

export const TEXT_VERSION = "Text version";
export const LOADING_ACTIVITY = "Loading the activity…";
/** Key of the switch state in the lesson-visit memory, so it holds from screen to screen. */
export const TEXT_VERSION_KEY = "slot:text-version";

export interface InteractionSlotProps {
  interaction: { id: string; props: Record<string, unknown> };
  stepId: string;
  headingId: string;
  quiz: readonly QuizItem[];
  /** `?fallback=1`: open the text version. */
  forceFallback: boolean;
  onDone: () => void;
  visit: Map<string, unknown>;
  className?: string;
}

export function InteractionSlot({
  interaction,
  stepId,
  headingId,
  quiz,
  forceFallback,
  onDone,
  visit,
  className,
}: InteractionSlotProps) {
  const entry = findInteraction(interaction.id);
  const [textVersion, setTextVersion] = useState(
    () => forceFallback || visit.get(TEXT_VERSION_KEY) === true,
  );
  if (!entry) return null;
  const parsed = entry.props.safeParse(interaction.props);
  if (!parsed.success) return null;

  const hasFallback = entry.fallback !== "same";
  const Component =
    hasFallback && textVersion ? (entry.fallback as typeof entry.component) : entry.component;

  return (
    // biome-ignore lint/a11y/useSemanticElements: a fieldset needs a legend; the step h2 names the group (05-UI-SPEC)
    <div
      data-interaction={entry.id}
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
      <Suspense
        fallback={
          <p role="status" className="text-body">
            {LOADING_ACTIVITY}
          </p>
        }
      >
        <Component
          props={parsed.data as never}
          stepId={stepId}
          quiz={quiz}
          onDone={onDone}
          headingId={headingId}
          visit={visit}
        />
      </Suspense>
    </div>
  );
}

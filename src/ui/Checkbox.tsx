import { Checkbox as BaseCheckbox } from "@base-ui/react/checkbox";
import { CheckboxGroup as BaseCheckboxGroup } from "@base-ui/react/checkbox-group";
import { type ReactNode, useId } from "react";
import { CheckIcon } from "./icons/index.tsx";

/**
 * A tick box on Base UI. The whole row is the label (a 44 px target, 8 px from the next row), the
 * box is 24 px and the checked box is a chalk fill with a page-coloured tick (DESIGN.md §5). The tick is an icon, so the
 * state never rests on colour alone. Use it inside a `CheckboxGroup`, which names it by `value`.
 */
export interface CheckboxProps {
  /** The name of this box inside its group; it is what the group's value list holds. */
  value: string;
  /** Visible label; its text is the box's accessible name. */
  label: ReactNode;
  disabled?: boolean;
  className?: string;
}

// Same 44 px target and 24 px face as the single checkbox of Choice.tsx; here the row is the label
// and spans the whole width, so any part of it ticks the box.
const TARGET =
  "group inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md outline-offset-[-2px] fv:outline-2 fv:outline-focus-ring data-disabled:cursor-not-allowed";
const FACE =
  "inline-flex size-6 items-center justify-center rounded-sm border-2 border-control-border bg-surface-page text-surface-page group-data-checked:border-ink group-data-checked:bg-ink";

export function Checkbox({ value, label, disabled, className }: CheckboxProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      data-checkbox-row={value}
      className={`flex min-h-11 w-full cursor-pointer select-none items-center gap-1 rounded-md pr-2 text-body text-ink hov:bg-surface-panel has-data-disabled:cursor-not-allowed has-data-disabled:opacity-50${className ? ` ${className}` : ""}`}
    >
      <BaseCheckbox.Root id={id} name={value} disabled={disabled} className={TARGET}>
        <span className={FACE}>
          <BaseCheckbox.Indicator className="flex data-unchecked:hidden">
            <CheckIcon className="size-4" />
          </BaseCheckbox.Indicator>
        </span>
      </BaseCheckbox.Root>
      <span className="min-w-0 flex-1 break-words">{label}</span>
    </label>
  );
}

export interface CheckboxGroupProps {
  /** The question, a `legend` of a `fieldset`. */
  legend: ReactNode;
  legendClassName?: string;
  /** Names of the ticked boxes. */
  value: readonly string[];
  /** The one box the learner just ticked or unticked; the caller decides what else changes. */
  onToggle: (name: string) => void;
  children: ReactNode;
  className?: string;
}

/** The one name that differs between two lists (a toggle changes exactly one), else undefined. */
export function changedName(
  before: readonly string[],
  after: readonly string[],
): string | undefined {
  const added = after.find((name) => !before.includes(name));
  return added ?? before.find((name) => !after.includes(name));
}

/** A `fieldset` with a `legend` around a Base UI checkbox group. The caller owns the ticked list. */
export function CheckboxGroup({
  legend,
  legendClassName,
  value,
  onToggle,
  children,
  className,
}: CheckboxGroupProps) {
  return (
    <BaseCheckboxGroup
      value={[...value]}
      onValueChange={(next) => {
        const name = changedName(value, next);
        if (name !== undefined) onToggle(name);
      }}
      render={<fieldset />}
      className={`m-0 flex min-w-0 flex-col gap-2 border-0 p-0${className ? ` ${className}` : ""}`}
    >
      <legend className={`mb-2 p-0${legendClassName ? ` ${legendClassName}` : ""}`}>
        {legend}
      </legend>
      {children}
    </BaseCheckboxGroup>
  );
}

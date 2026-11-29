// "Settings" on /progress (06-UI-SPEC "Progress /progress" item 5, D-04, D-28): reviews a day, captions
// and focus mode, one control per row. Each change is stored at once through `putSetting` and used by
// /review (the cap) and the lesson runtime (captions, focus). Changing the cap also lets today's queue
// be built again with the new number when no card of it was answered yet.
import { useEffect, useState } from "react";
import { REVIEW_CAPS } from "../../progress/schema.ts";
import {
  dropTodayQueueIfUnanswered,
  putSetting,
  type SettingValues,
} from "../../progress/settings.ts";
import { Select } from "../../ui/Select.tsx";
import { Switch } from "../../ui/Switch.tsx";

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";
/** A switch's label has 8 px of its own padding, so its helper starts there; the select's starts at its edge. */
const HELPER = "text-ink-muted text-label";
const SWITCH_HELPER = `px-2 ${HELPER}`;

const CAP_OPTIONS = REVIEW_CAPS.map((n) => ({ value: String(n), label: String(n) }));

export interface SettingsSectionProps {
  /** The stored values, each already defaulted. */
  settings: SettingValues;
}

export function SettingsSection({ settings }: SettingsSectionProps) {
  const [cap, setCap] = useState(settings.reviewCap);
  const [captions, setCaptions] = useState(settings.captions);
  const [focus, setFocus] = useState(settings.focus);
  // A change seen later (an import, another tab) replaces what the controls show.
  useEffect(() => setCap(settings.reviewCap), [settings.reviewCap]);
  useEffect(() => setCaptions(settings.captions), [settings.captions]);
  useEffect(() => setFocus(settings.focus), [settings.focus]);

  function changeCap(value: string) {
    const next = Number(value) as SettingValues["reviewCap"];
    if (!REVIEW_CAPS.includes(next)) return;
    setCap(next);
    void putSetting("reviewCap", next).then((stored) => {
      if (stored) void dropTodayQueueIfUnanswered();
    });
  }

  return (
    <section
      aria-labelledby="settings"
      className="flex flex-col gap-4 border-control-border border-t pt-8"
    >
      <h2 id="settings" className={H2}>
        Settings
      </h2>
      <div className="flex flex-col gap-4">
        <div data-setting="reviewCap" className="flex flex-col gap-1">
          <Select
            label="Reviews a day"
            options={CAP_OPTIONS}
            value={String(cap)}
            onValueChange={changeCap}
            className="max-w-48"
          />
          <p className={HELPER}>Cards past this number move to later days.</p>
        </div>
        <div data-setting="captions" className="flex flex-col gap-1">
          <Switch
            label="Captions"
            checked={captions}
            onCheckedChange={(next) => {
              setCaptions(next);
              void putSetting("captions", next);
            }}
            className="self-start"
          />
          <p className={SWITCH_HELPER}>
            Shows a line under moving pitches that says what is happening.
          </p>
        </div>
        <div data-setting="focus" className="flex flex-col gap-1">
          <Switch
            label="Focus mode"
            checked={focus}
            onCheckedChange={(next) => {
              setFocus(next);
              void putSetting("focus", next);
            }}
            className="self-start"
          />
          <p className={SWITCH_HELPER}>Lessons show only the current step.</p>
        </div>
      </div>
    </section>
  );
}

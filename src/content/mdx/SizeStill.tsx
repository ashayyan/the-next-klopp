// `<SizeStill show="…" />` (07-04, ADR 0016): a still of the pitch-size board for the screens whose
// slot already runs another interaction (the golden lesson's reveal, run by `predict-then-reveal`)
// and for the see steps and the loop lesson thumbnails. It draws the same `PitchSizeBoard` as the
// interaction in display mode, from the closed presets in `pitch-size/model.ts`, so a lesson file
// needs no array attributes (the validator refuses JSX expressions). Like `<Visual>`, it renders in
// the lesson frame's visual region and registers the screen as a visual screen; its legend goes to
// the frame's legend region. The board text (chips) is not prose: `data-scene-still` hides it from
// the word count, as for a scene still.
//
// `show` is one of standard, law1, international, ranges, answer. The validator refuses any other
// value (`unknown-component`); the component draws nothing for one, so an unchecked file can never
// put an unknown preset on screen (threat T-07-08).

import { isSizeStillShow, STILL_PRESETS } from "../../interactions/pitch-size/model.ts";
import { PitchSizeBoard } from "../../interactions/pitch-size/PitchSize.tsx";
import { Visual } from "./Visual.tsx";

export interface SizeStillProps {
  show: string;
}

export function SizeStill({ show }: SizeStillProps) {
  if (!isSizeStillShow(show)) return null;
  const preset = STILL_PRESETS[show];
  return (
    <Visual>
      <div data-scene-still="size" data-size-still={show} className="flex min-w-0 flex-col gap-2">
        <PitchSizeBoard
          size={preset.field}
          outlines={preset.outlines}
          zones={preset.zones}
          answer={preset.answer}
          title={preset.title}
        />
      </div>
    </Visual>
  );
}

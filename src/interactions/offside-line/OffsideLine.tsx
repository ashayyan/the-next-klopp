import type { OffsideLineProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import OffenceMode from "./OffenceMode.tsx";
import PositionMode from "./PositionMode.tsx";

export default function OffsideLine(interaction: InteractionComponentProps<OffsideLineProps>) {
  if (interaction.props.mode === "position") return <PositionMode {...interaction} />;
  if (interaction.props.mode === "offence") return <OffenceMode {...interaction} />;
  return (
    <div
      data-offside-line=""
      data-mode={interaction.props.mode}
      className="rounded-md border border-control-border p-4"
    >
      <p className="text-label text-ink-muted">
        The {interaction.props.mode} mode is not built yet.
      </p>
    </div>
  );
}

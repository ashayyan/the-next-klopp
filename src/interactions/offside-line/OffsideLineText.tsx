import type { OffsideLineProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { PositionTextMode } from "./PositionMode.tsx";

export default function OffsideLineText(interaction: InteractionComponentProps<OffsideLineProps>) {
  if (interaction.props.mode === "position") return <PositionTextMode {...interaction} />;
  return (
    <div data-offside-line-text="" data-mode={interaction.props.mode}>
      <p className="text-body text-ink">The {interaction.props.mode} mode is not built yet.</p>
    </div>
  );
}

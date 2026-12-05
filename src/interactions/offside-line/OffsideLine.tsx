import type { OffsideLineProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import JudgeMode from "./JudgeMode.tsx";
import OffenceMode from "./OffenceMode.tsx";
import PositionMode from "./PositionMode.tsx";

export default function OffsideLine(interaction: InteractionComponentProps<OffsideLineProps>) {
  if (interaction.props.mode === "position") return <PositionMode {...interaction} />;
  if (interaction.props.mode === "offence") return <OffenceMode {...interaction} />;
  if (interaction.props.mode === "judge") return <JudgeMode {...interaction} />;
  return null;
}

// The text version of `predict-then-reveal` (05-UI-SPEC "Registered interactions"): the predict
// screen as a radio list only and the reveal written out in text, with no pitch. Same props, same
// visit memory and the same assertDone as the main version.
import type { PredictThenRevealProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { PredictThenRevealScreens } from "./PredictThenReveal.tsx";

export default function PredictFallback(props: InteractionComponentProps<PredictThenRevealProps>) {
  return <PredictThenRevealScreens {...props} version="text" />;
}

// The text version of `order-sequence` (05-UI-SPEC "Registered interactions"): the same list and the
// same Move up / Move down buttons, with no drag handle and no reorder slide. Same props, same
// oracle and the same assertDone as the main version.
import type { OrderSequenceProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";
import { OrderSequenceScreen } from "./OrderSequence.tsx";

export default function OrderFallback(props: InteractionComponentProps<OrderSequenceProps>) {
  return <OrderSequenceScreen {...props} drag={false} />;
}

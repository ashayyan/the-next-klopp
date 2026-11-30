// `<ReplicaFrame frame="…" />` (07-15, D-12): a static practice copy of a real screen for the app
// tour's hook, see and reveal screens, whose slot is not running the live task. It renders the same
// replica parts as the `app-replica` interaction, with every control still. Like `<SizeStill>`, it
// renders in the lesson frame's visual region and registers the screen as a visual screen. The copy
// is demo text, not lesson prose, so it is marked `data-scene-still` and stays out of the word count.
//
// `frame` is one of home, short-session, recap, app-bar and `callouts` is on (default) or off. The
// validator refuses any other value (`unknown-component`); the component draws nothing for one, so
// an unchecked file can never put an unknown screen in a lesson (threat T-07-36).
import { isReplicaFrame, REPLICA_CALLOUT_MODES } from "../../interactions/app-replica/frames.ts";
import { StaticReplica } from "../../interactions/app-replica/replicas.tsx";
import { Visual } from "./Visual.tsx";

export interface ReplicaFrameProps {
  frame: string;
  callouts?: string;
}

export function ReplicaFrame({ frame, callouts = "on" }: ReplicaFrameProps) {
  if (!isReplicaFrame(frame)) return null;
  if (!(REPLICA_CALLOUT_MODES as readonly string[]).includes(callouts)) return null;
  return (
    <Visual>
      <StaticReplica frame={frame} callouts={callouts === "on"} />
    </Visual>
  );
}

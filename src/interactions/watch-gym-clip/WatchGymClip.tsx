// `watch-gym-clip` (08-11, D-35, D-39, UI-SPEC "Watch Gym player" embedded mode): one Watch Gym
// mission inside a lesson step. It loads the mission by id from the lazy Watch Gym chunk and renders
// the player in `embedded` mode: the question card, the clip, the panel with its own "Text version"
// switch (so the registry entry is its own text version), a quiet "Check answer", "Show the answer",
// the reveal and "Watch it again"; no "Next clip" and no "That’s enough", so the lesson CTA stays the
// screen's one primary. The step is done once the answer is revealed. The answer is stored as a
// `watch-gym` attempt by the player (no review card), not reported to the lesson frame.
//
// The id comes from lesson.json (T-08-25): it is a strict kebab id, compared with the build's mission
// list only, and an id this build does not include shows the clip data error panel.
import { useCallback, useEffect, useState } from "react";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { CLIP_ERROR_BODY, CLIP_ERROR_HEADING, CLIP_LOADING } from "../../watch-gym/ClipStage.tsx";
import {
  isMissionId,
  loadMissions,
  type MissionEntry,
  missionById,
} from "../../watch-gym/missions.ts";
import { WatchGymPlayer } from "../../watch-gym/WatchGymPlayer.tsx";
import type { WatchGymClipProps } from "../schemas.ts";
import type { InteractionComponentProps } from "../types.ts";

type Loaded =
  | { status: "loading" }
  | { status: "ready"; mission: MissionEntry }
  | { status: "error" };

export default function WatchGymClip({
  props,
  onDone,
}: InteractionComponentProps<WatchGymClipProps>) {
  const [state, setState] = useState<Loaded>({ status: "loading" });
  const [done, setDone] = useState(false);

  useEffect(() => {
    let live = true;
    if (!isMissionId(props.missionId)) {
      setState({ status: "error" });
      return;
    }
    setState({ status: "loading" });
    loadMissions()
      .then((missions) => {
        const mission = missionById(missions, props.missionId);
        if (live) setState(mission ? { status: "ready", mission } : { status: "error" });
      })
      .catch(() => {
        if (live) setState({ status: "error" });
      });
    return () => {
      live = false;
    };
  }, [props.missionId]);

  // A clip that cannot load must not strand the learner: the step CTA appears, as after a slot error.
  const failed = state.status === "error";
  useEffect(() => {
    if (failed) onDone();
  }, [failed, onDone]);

  const onRevealed = useCallback(() => {
    setDone(true);
    onDone();
  }, [onDone]);

  return (
    <div
      data-watch-gym-clip={props.missionId}
      data-state={state.status}
      data-done={done ? "true" : undefined}
      className="flex w-full min-w-0 flex-col gap-4"
    >
      {state.status === "loading" ? (
        <p role="status" className="text-label text-ink-muted">
          {CLIP_LOADING}
        </p>
      ) : state.status === "error" ? (
        <StatusPanel tone="danger" heading={CLIP_ERROR_HEADING} body={CLIP_ERROR_BODY} />
      ) : (
        <WatchGymPlayer mission={state.mission} mode="embedded" onRevealed={onRevealed} />
      )}
    </div>
  );
}

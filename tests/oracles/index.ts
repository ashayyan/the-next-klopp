// Oracle map: interaction registry id to the code that completes it (tests/oracles/<id>.ts, which
// exports `complete` and `assertDone`). The walker fails a lesson step whose interaction has no
// entry, and src/interactions/registry.test.ts fails a registry entry with no oracle here.
import type { Oracle } from "../walker/drivers.ts";
import * as appReplica from "./app-replica.ts";
import * as arrangeShape from "./arrange-shape.ts";
import * as converterProbe from "./converter-probe.ts";
import * as dragPlayer from "./drag-player.ts";
import * as loopSteps from "./loop-steps.ts";
import * as offsideLine from "./offside-line.ts";
import * as orderSequence from "./order-sequence.ts";
import * as pitchExplorer from "./pitch-explorer.ts";
import * as pitchSize from "./pitch-size.ts";
import * as predictThenReveal from "./predict-then-reveal.ts";
import * as quizChoice from "./quiz-choice.ts";
import * as scenePlayback from "./scene-playback.ts";
import * as tapPitch from "./tap-pitch.ts";
import * as watchGymClip from "./watch-gym-clip.ts";

export const ORACLES: Record<string, Oracle<unknown>> = {
  "quiz-choice": quizChoice,
  "predict-then-reveal": predictThenReveal,
  "order-sequence": orderSequence,
  "scene-playback": scenePlayback,
  "drag-player": dragPlayer,
  "converter-probe": converterProbe,
  "tap-pitch": tapPitch,
  "arrange-shape": arrangeShape,
  "pitch-size": pitchSize,
  "pitch-explorer": pitchExplorer,
  "app-replica": appReplica,
  "loop-steps": loopSteps,
  "watch-gym-clip": watchGymClip,
  "offside-line": offsideLine,
};

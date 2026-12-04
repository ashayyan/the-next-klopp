// The lesson step's state, shared by the three directions: which shape is shown, the morph clock
// between the two shapes, and the blended positions. Reversible: switching mid-morph turns around.
import { type RefObject, useMemo, useRef, useState } from "react";
import type { ScenePoint } from "../../../scene/schema.ts";
import { useMorphClock } from "./frame.tsx";
import {
  ballAt,
  blend,
  CALLOUTS,
  type Callout,
  positions,
  type ShapeState,
  STONES,
} from "./lesson-scene.ts";

const FROM = positions("without");
const TO = positions("with");
const BALL_FROM = ballAt("without");
const BALL_TO = ballAt("with");

export interface LessonView {
  state: ShapeState;
  setState: (s: ShapeState) => void;
  /** 0 = without the ball, 1 = with it. */
  t: number;
  pos: Record<string, ScenePoint>;
  ball: ScenePoint;
  callouts: Callout[];
  /** Stones now and in each end state. */
  stones: { now: ScenePoint; from: ScenePoint; to: ScenePoint };
  anchor: RefObject<HTMLDivElement | null>;
}

export function useLesson(): LessonView {
  const anchor = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<ShapeState>("with");
  const t = useMorphClock(state === "with" ? 1 : 0, anchor);
  const pos = useMemo(() => blend(FROM, TO, t), [t]);
  const ball = {
    x: BALL_FROM.x + (BALL_TO.x - BALL_FROM.x) * t,
    y: BALL_FROM.y + (BALL_TO.y - BALL_FROM.y) * t,
  };
  const zero = { x: 0, y: 0 };
  return {
    state,
    setState,
    t,
    pos,
    ball,
    callouts: CALLOUTS[state],
    stones: { now: pos[STONES] ?? zero, from: FROM[STONES] ?? zero, to: TO[STONES] ?? zero },
    anchor,
  };
}

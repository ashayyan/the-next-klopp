// The provider of the case-study clock (08.1-14, ADR 0039): `Step` wraps a case-study screen in
// this, the Beats register their times here, and the lazy BeatScrub mounts once one beat exists —
// the scroll driver and its motion import stay out of the lesson route until a case study with
// Beats actually renders. Thin: the wiring is registration and the target ref, nothing else.
import { lazy, type ReactNode, type RefObject, Suspense, useMemo, useRef, useState } from "react";
import { CaseStudyContext, makeCaseStudyClock } from "./caseStudy.ts";

const BeatScrub = lazy(() => import("./BeatScrub.tsx"));

export function CaseStudyProvider({
  targetRef,
  children,
}: {
  targetRef: RefObject<HTMLElement | null>;
  children: ReactNode;
}) {
  const clock = useMemo(() => makeCaseStudyClock(), []);
  const timesRef = useRef<number[]>([]);
  const [beats, setBeats] = useState(0);
  const value = useMemo(
    () => ({
      clock,
      registerBeat: (t: number) => {
        timesRef.current = [...timesRef.current, t];
        setBeats((n) => n + 1);
        return () => {
          timesRef.current = timesRef.current.filter((x) => x !== t);
          setBeats((n) => n - 1);
        };
      },
      times: () => timesRef.current,
      target: targetRef,
    }),
    [clock, targetRef],
  );
  return (
    <CaseStudyContext.Provider value={value}>
      {children}
      {beats > 0 ? (
        <Suspense fallback={null}>
          <BeatScrub />
        </Suspense>
      ) : null}
    </CaseStudyContext.Provider>
  );
}

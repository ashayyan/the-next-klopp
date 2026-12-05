// The one scroll listener of a case-study step (08.1-14, ADR 0039; STYLE.md §5): motion's
// `useScroll` over the step's text region, each change mapping progress through `beatTimeAt`
// into the step's clock — scroll position only seeks the scene clock, it never eases, springs
// or reveals (ADR 0009). Under reduced motion the time snaps to the beat in view. Lazy-loaded
// by the provider so motion stays off lesson routes without Beats. Renders nothing.
import { useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { useEffect } from "react";
import { beatTimeAt } from "./beats.ts";
import { useCaseStudy } from "./caseStudy.ts";

export default function BeatScrub() {
  const cs = useCaseStudy();
  const reduce = useReducedMotion() === true;
  const { scrollYProgress } = useScroll({
    target: cs?.target,
    offset: ["start center", "end center"],
  });
  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (!cs) return;
    cs.clock.set(beatTimeAt(p, cs.times(), reduce));
  });
  // The first paint is a scroll position too: without it the figure would wait for the first scroll.
  useEffect(() => {
    if (!cs) return;
    cs.clock.set(beatTimeAt(scrollYProgress.get(), cs.times(), reduce));
  }, [cs, scrollYProgress, reduce]);
  return null;
}

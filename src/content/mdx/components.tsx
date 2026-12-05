// Components lesson MDX can use without importing them: the map is handed to MDXProvider, so a
// lesson file holds no import (05-CONTEXT "Lesson file format and layout").
import type { MDXComponents } from "mdx/types";
import {
  Children,
  type ComponentProps,
  isValidElement,
  lazy,
  type ReactNode,
  Suspense,
  useCallback,
  useRef,
} from "react";
import { Link as RouterLink, useInRouterContext } from "react-router";
import { LINK_CLASS, Link } from "../../ui/Link.tsx";
import { useLessonFrame } from "../runtime/context.ts";
import { isAllowedUrl, isAppPath } from "../url.ts";
import { Beat } from "./Beat.tsx";
import { CardMark } from "./CardMark.tsx";
import { CaseStudyProvider } from "./CaseStudyProvider.tsx";
import { ConnectRow } from "./ConnectRow.tsx";
import { Contested } from "./Contested.tsx";
import { Fact } from "./Fact.tsx";
import { Num } from "./Num.tsx";
import type { ReplicaFrameProps } from "./ReplicaFrame.tsx";
import { Rule } from "./Rule.tsx";
import { SizeStill } from "./SizeStill.tsx";
import { Stat } from "./Stat.tsx";
import { Term } from "./Term.tsx";
import { Visual } from "./Visual.tsx";

export interface StepProps {
  id: string;
  children?: ReactNode;
}

/** The display face at the direction's stretch (DESIGN.md 3.2), as Dialog.tsx uses it. */
const HEADING =
  "font-display text-heading [font-stretch:var(--font-display-stretch)] focus:outline-none";

/**
 * The `##` that opens a `<Step>`: the step heading `h2`. Inside the lesson frame it takes the
 * frame's id and `tabIndex={-1}`, so a screen change can move focus to it.
 */
export function StepHeading({ children, className, ...props }: ComponentProps<"h2">) {
  const frame = useLessonFrame();
  const onHeadingMount = frame?.onHeadingMount;
  const ref = useCallback(
    (el: HTMLHeadingElement | null) => {
      if (el && onHeadingMount) onHeadingMount(el);
    },
    [onHeadingMount],
  );
  return (
    <h2
      {...props}
      ref={ref}
      id={frame?.headingId ?? props.id}
      tabIndex={frame ? -1 : props.tabIndex}
      className={`${HEADING}${frame?.headingClassName ? ` ${frame.headingClassName}` : ""}${className ? ` ${className}` : ""}`}
    >
      {children}
    </h2>
  );
}

function isHeading(node: ReactNode): boolean {
  return isValidElement(node) && (node.type === StepHeading || node.type === "h2");
}

/**
 * One lesson screen. Inside the lesson frame only the current step renders, so the learner sees
 * one screen at a time; outside it (MDX on its own) every step renders. The heading and the body
 * are separate boxes so the frame can order them around the visual below 1280 px.
 */
export function Step({ id, children }: StepProps) {
  const frame = useLessonFrame();
  const sectionRef = useRef<HTMLElement | null>(null);
  if (frame && (frame.step.screen ?? frame.step.id) !== id) return null;
  const nodes = Children.toArray(children);
  const headingAt = nodes.findIndex(isHeading);
  const heading = headingAt === -1 ? null : nodes[headingAt];
  const body = headingAt === -1 ? nodes : nodes.filter((_, i) => i !== headingAt);
  const section = (
    <section ref={sectionRef} data-lesson-step data-step-id={id} className={frame?.stepClassName}>
      {heading}
      <div
        data-step-body
        className={`flex max-w-prose flex-col gap-4 text-body ${frame?.bodyClassName ?? ""}`}
      >
        {body}
      </div>
    </section>
  );
  // A case-study step wraps its beats in the shared clock (08.1-14, ADR 0039): scroll scrubs and
  // every Beat button seeks the one pinned figure. The ref measures the scrub over this section.
  if (frame?.lesson.template === "case-study") {
    return <CaseStudyProvider targetRef={sectionRef}>{section}</CaseStudyProvider>;
  }
  return section;
}

/**
 * A markdown link in a lesson. The link rule is checked again at render (CR-02): a URL that is
 * not https or an in-app path renders as plain text, never as a live href. An in-app path
 * navigates through the router; an https link opens with no opener or referrer.
 */
export function LessonLink({ href, children }: ComponentProps<"a">) {
  const inRouter = useInRouterContext();
  if (typeof href !== "string" || !isAllowedUrl(href)) return <span>{children}</span>;
  if (isAppPath(href) && inRouter) {
    return (
      <RouterLink to={href.trim()} data-variant="inline" className={LINK_CLASS}>
        {children}
      </RouterLink>
    );
  }
  return isAppPath(href) ? (
    <Link href={href.trim()}>{children}</Link>
  ) : (
    <Link href={href.trim()} rel="noopener noreferrer">
      {children}
    </Link>
  );
}

// The app-tour replica (07-19): its code loads only on a lesson that uses `<ReplicaFrame>`, so no
// other lesson route carries it. While it loads, an empty `<Visual>` registers the screen as a
// visual screen, so the frame lays it out the same way before and after the chunk arrives.
const LazyReplicaFrame = lazy(() =>
  import("./ReplicaFrame.tsx").then((m) => ({ default: m.ReplicaFrame })),
);

function ReplicaFrame(props: ReplicaFrameProps) {
  return (
    <Suspense fallback={<Visual />}>
      <LazyReplicaFrame {...props} />
    </Suspense>
  );
}

export const lessonComponents: MDXComponents = {
  Step,
  Visual,
  SizeStill,
  CardMark,
  Beat,
  ReplicaFrame,
  ConnectRow,
  Fact,
  Stat,
  Rule,
  Contested,
  Num,
  Term,
  h2: StepHeading,
  a: LessonLink,
};

// The role card of the Role Map (07-UI-SPEC "Role Map" 5, D-32): the full title as `h2`, its group, and
// `h3` sections. A senior role shows Purpose, Responsibilities, Reports to, Who reports to them and
// Decisions they own; a supporting role shows Purpose and Reports to. Each factual line ends with its
// source chips. A line no source states says "Not stated in public job ads" with no chip, never a
// guess. A line a source shows only as a pattern says "Typical structure, varies by club." before its
// chips. "Lessons that build this role" lists shipped lessons as links, or says they are coming.
import { Fragment, type ReactNode, useMemo } from "react";
import { useNavigate } from "react-router";
import { ClaimScopeContext } from "../../content/mdx/claimContext.ts";
import { SourceChip } from "../../content/mdx/SourceChip.tsx";
import { type RoleCard as Card, type RoleLessonRef, roleScope } from "../../roles/content.ts";
import {
  LESSONS_HEADING,
  LESSONS_NONE,
  NOT_STATED,
  SECTION,
  TYPICAL_NOTE,
  YOUR_TARGET,
} from "../../roles/copy.ts";
import type { RoleLine, RoleReportLine } from "../../schemas/roleCards.ts";
import { Link } from "../../ui/Link.tsx";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { Surface } from "../../ui/Surface.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";

const H2 = "break-words font-display text-heading [font-stretch:var(--font-display-stretch)]";
const H3 = "font-semibold text-label text-ink";
const MUTED = "text-ink-muted text-label";

export interface RoleCardProps {
  card: Card;
  /** The full title of the role. */
  title: string;
  /** The group of the role in words ("Coaching"). */
  groupTitle: string;
  /** Every card, to list the roles that report to this one. */
  cards: readonly Card[];
  titleOf: (id: string) => string;
  lessons: readonly RoleLessonRef[];
  isTarget: boolean;
}

/** The source ids a line cites, or none for a line no source states. */
function sourcesOf(line: RoleLine | RoleReportLine): readonly string[] {
  return "notStated" in line ? [] : line.sources;
}

/** Registry ids in the order the card shows them, each once: the chip numbers of this card. */
export function cardCitations(card: Card, reporters: readonly Card[]): string[] {
  const lines: (RoleLine | RoleReportLine)[] = [
    card.purpose,
    ...(card.responsibilities ?? []),
    card.reportsTo,
    ...reporters.map((r) => r.reportsTo),
    ...(card.decisions ?? []),
  ];
  return [...new Set(lines.flatMap(sourcesOf))];
}

function NotStated() {
  return (
    <span data-not-stated="" className={MUTED}>
      {NOT_STATED}
    </span>
  );
}

/** One line: its words, the typical note when no source states it exactly, then its chips. */
function Line({ line }: { line: RoleLine | RoleReportLine }) {
  if ("notStated" in line) return <NotStated />;
  return (
    <>
      {line.text}
      {line.stated ? null : (
        <span data-typical="" className={`${MUTED} ml-1`}>
          {TYPICAL_NOTE}
        </span>
      )}
      {line.sources.map((id) => (
        <SourceChip key={id} cite={id} />
      ))}
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h3 className={H3}>{title}</h3>
      <div className="mt-1 text-body">{children}</div>
    </section>
  );
}

/** A list of lines (at most 5), or the plain statement that no source states any. */
function LineList({ lines }: { lines: readonly RoleLine[] | undefined }) {
  const shown = (lines ?? []).slice(0, 5);
  if (shown.length === 0 || shown.every((line) => "notStated" in line)) return <NotStated />;
  return (
    <ul className="m-0 list-disc space-y-1 pl-5">
      {shown.map((line, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed, ordered list that never reorders
        <li key={index} className="break-words">
          <p className="m-0">
            <Line line={line} />
          </p>
        </li>
      ))}
    </ul>
  );
}

export function RoleCard({
  card,
  title,
  groupTitle,
  cards,
  titleOf,
  lessons,
  isTarget,
}: RoleCardProps) {
  const navigate = useNavigate();
  const reporters = useMemo(
    () =>
      cards.filter((other) => !("notStated" in other.reportsTo) && other.reportsTo.to === card.id),
    [cards, card.id],
  );
  const scope = useMemo(() => roleScope(cardCitations(card, reporters)), [card, reporters]);
  const senior = card.tier === "senior";

  return (
    <ClaimScopeContext.Provider value={scope}>
      <Surface level="panel" className="rounded-md p-4 md:p-6">
        <article data-role-card={card.id} data-tier={card.tier}>
          <h2 className={H2}>{title}</h2>
          <p className={`mt-1 flex flex-wrap items-center gap-2 ${MUTED}`}>
            <span>{groupTitle}</span>
            {isTarget ? <Badge kind="neutral">{YOUR_TARGET}</Badge> : null}
          </p>

          <Section title={SECTION.purpose}>
            <p className="m-0 break-words">
              <Line line={card.purpose} />
            </p>
          </Section>

          {senior ? (
            <Section title={SECTION.responsibilities}>
              <LineList lines={card.responsibilities} />
            </Section>
          ) : null}

          <Section title={SECTION.reportsTo}>
            <p className="m-0 break-words">
              <Line line={card.reportsTo} />
            </p>
          </Section>

          {senior ? (
            <Section title={SECTION.reports}>
              {reporters.length === 0 ? (
                <NotStated />
              ) : (
                <ul className="m-0 list-disc space-y-1 pl-5">
                  {reporters.map((other) => (
                    <li key={other.id} className="break-words">
                      <p className="m-0">
                        {titleOf(other.id)}
                        {"notStated" in other.reportsTo ? null : (
                          <Fragment>
                            {other.reportsTo.stated ? null : (
                              <span className={`${MUTED} ml-1`}>{TYPICAL_NOTE}</span>
                            )}
                            {other.reportsTo.sources.map((id) => (
                              <SourceChip key={id} cite={id} />
                            ))}
                          </Fragment>
                        )}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          ) : null}

          {senior ? (
            <Section title={SECTION.decisions}>
              <LineList lines={card.decisions} />
            </Section>
          ) : null}

          <Section title={LESSONS_HEADING}>
            {lessons.length === 0 ? (
              <p className="m-0">{LESSONS_NONE}</p>
            ) : (
              <ul className="m-0 list-none p-0">
                {lessons.map((lesson) => (
                  <li key={lesson.id}>
                    <Link
                      variant="standalone"
                      href={lesson.route}
                      onClick={inAppClick(navigate, lesson.route)}
                    >
                      {lesson.title}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </article>
      </Surface>
    </ClaimScopeContext.Provider>
  );
}

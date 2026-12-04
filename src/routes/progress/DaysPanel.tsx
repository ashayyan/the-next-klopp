// "Days learned" on /progress (06-UI-SPEC "Progress /progress" item 2, D-33, PROG-03): two figures in
// one panel, the days learned this month and the days learned in total, side by side at every width.
// No calendar, no run of days and no gap: a day is a day. The month begins again at 0, which is a
// fresh start; the total never goes down. Static: no count-up (D-48).
import type { StudyDayCounts } from "../../progress/studyDays.ts";
import { Surface } from "../../ui/Surface.tsx";

const H2 = "font-display text-heading [font-stretch:var(--font-display-stretch)]";

function Figure({ value, caption, id }: { value: number; caption: string; id: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="order-2 text-ink-muted text-label">{caption}</dt>
      <dd
        data-stat-figure
        data-days={id}
        className="order-1 font-pixel text-display tabular-nums leading-none"
      >
        {value}
      </dd>
    </div>
  );
}

export function DaysPanel({ counts }: { counts: StudyDayCounts }) {
  return (
    <section aria-labelledby="days-learned" data-progress-days className="flex flex-col gap-4">
      <h2 id="days-learned" className={H2}>
        Days learned
      </h2>
      <Surface level="panel" className="flex flex-col gap-4 rounded-lg p-4 md:p-6">
        {counts.total === 0 ? (
          <p data-days-empty className="text-body">
            Nothing recorded yet. Your first lesson screen counts as your first day.
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-4">
              <Figure id="month" value={counts.thisMonth} caption="Days learned this month" />
              <Figure id="total" value={counts.total} caption="Days learned in total" />
            </dl>
            <p className="text-ink-muted text-label">
              A day counts when you finish one lesson screen, one review card or a short session.
            </p>
          </>
        )}
      </Surface>
    </section>
  );
}

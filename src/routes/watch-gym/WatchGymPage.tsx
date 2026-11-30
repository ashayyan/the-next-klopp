// `/watch-gym` (08-13, UI-SPEC "Watch Gym list", E10, D-34, D-36): the Level 1 clips as list rows in
// curriculum order, the one-tap "One clip, about 2 min" entry point and the intro-lesson line while
// that lesson is not finished. The loader reads everything the first render shows (the clips played,
// the finished lessons, the mission chunk), so a "Played" badge is there with its row and never after
// it (E10 loading). Nothing here shows a score, a percentage, a count of played clips or a time
// spent. It never throws: a store that cannot be read is "nothing played", a chunk that fails to load
// is one status panel.
import { useRef } from "react";
import { useLoaderData, useNavigate, useSearchParams } from "react-router";
import { loadChapters } from "../../content/chapters.ts";
import { lessons } from "../../content/lessons.ts";
import { readListProgress } from "../../progress/listProgress.ts";
import { Button } from "../../ui/Button.tsx";
import { Link } from "../../ui/Link.tsx";
import { Badge } from "../../ui/lesson/Badge.tsx";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { inAppClick } from "../../ui/shell/Breadcrumb.tsx";
import { ListRow, RowList } from "../../ui/shell/ListRow.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import {
  clipSeconds,
  INTRO_LESSON_ID,
  NOT_PLAYED,
  oneClipHref,
  rowLine,
  showIntroLine,
} from "../../watch-gym/list.ts";
import { loadMissions, missionIds, UNKNOWN_MISSION_LINE } from "../../watch-gym/missions.ts";
import { lastPlayedClips } from "../../watch-gym/played.ts";
import { nextClip } from "../../watch-gym/select.ts";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";

export const WATCH_GYM = "Watch Gym";
export const LIST_BODY =
  "Short clips with one question each. Read the question, watch the clip, answer on the pitch beside it.";
export const ONE_CLIP = "One clip, about 2 min";
export const LEVEL_HEADING = "Level 1: one question per clip";
export const LATER_LEVELS =
  "Levels 2 to 5 come later: longer clips, one player, one unit, whole halves.";
export const OWN_CLIP_LINK = "Practise with your own clip";
export const OWN_CLIP_HREF = "/watch-gym/own-clip";
export const EMPTY_BODY = "No clips yet. The first clips arrive with Track 1.";
export const LIST_ERROR_HEADING = "The clips didn’t load";
export const LIST_ERROR_BODY = "Reload the page to try again.";
/** The track whose chapter titles the rows name (the missions' `chapterId` points into it). */
const CHAPTER_TRACK = "t01-the-game";

const H2 =
  "mb-2 font-display text-heading [font-stretch:var(--font-display-stretch)] focus:outline-none";

export interface ListRowData {
  id: string;
  title: string;
  /** Line 2 of the row, "{scoreline}. About {n} s. {chapter title}". */
  line: string;
}

export interface WatchGymPageData {
  /** The rows in curriculum order; null when the mission chunk did not load. */
  rows: ListRowData[] | null;
  /** When each clip was last played (ISO instant of its latest attempt). */
  lastPlayed: Record<string, string>;
  /** True while the intro lesson is in this build and not finished. */
  intro: { title: string } | null;
}

async function chapterTitles(): Promise<Map<string, string>> {
  const titles = new Map<string, string>();
  const loaded = await loadChapters(CHAPTER_TRACK);
  if (loaded?.kind === "loaded") {
    for (const chapter of loaded.chapters.chapters) titles.set(chapter.id, chapter.title);
  }
  return titles;
}

export async function loader(): Promise<WatchGymPageData> {
  const [lastPlayed, progress] = await Promise.all([lastPlayedClips(), readListProgress()]);
  const finished = new Set(
    progress.lessonProgress.filter((r) => r.finishedAt !== undefined).map((r) => r.lessonId),
  );
  const introLesson = lessons.find((lesson) => lesson.id === INTRO_LESSON_ID);
  const intro =
    introLesson &&
    showIntroLine(
      lessons.map((lesson) => lesson.id),
      finished,
    )
      ? { title: introLesson.title }
      : null;
  if (missionIds.length === 0) return { rows: [], lastPlayed, intro };
  try {
    const [missions, titles] = await Promise.all([loadMissions(), chapterTitles()]);
    const rows = missions.map(
      (mission): ListRowData => ({
        id: mission.id,
        title: mission.title,
        line: rowLine({
          scoreline: mission.clip?.match.scoreline,
          seconds: mission.clip ? clipSeconds(mission.clip.window) : undefined,
          chapterTitle: mission.chapterId ? titles.get(mission.chapterId) : undefined,
        }),
      }),
    );
    return { rows, lastPlayed, intro };
  } catch {
    return { rows: null, lastPlayed, intro };
  }
}

export default function WatchGymPage() {
  return <WatchGymView data={useLoaderData() as WatchGymPageData} />;
}

export function WatchGymView({ data }: { data: WatchGymPageData }) {
  const heading = useRef<HTMLHeadingElement>(null);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  usePageTitle(WATCH_GYM, { heading });
  const { rows, lastPlayed, intro } = data;
  const next = nextClip(rows?.map((row) => row.id) ?? [], new Map(Object.entries(lastPlayed)));
  const introHref = `/learn/${INTRO_LESSON_ID}`;

  return (
    <>
      <AppBar current="watch-gym" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="mx-auto w-full max-w-180">
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            {WATCH_GYM}
          </h1>
          {params.get("missing") === "1" ? (
            <p role="status" data-unknown-clip="" className="mt-2 text-ink-muted text-label">
              {UNKNOWN_MISSION_LINE}
            </p>
          ) : null}
          {rows === null ? (
            <StatusPanel
              className="mt-6"
              tone="danger"
              heading={LIST_ERROR_HEADING}
              body={LIST_ERROR_BODY}
            />
          ) : rows.length === 0 ? (
            <>
              <p className="mt-2 text-body">{EMPTY_BODY}</p>
              <p className="mt-4">
                <Link
                  variant="standalone"
                  href="/tracks/t01-the-game"
                  onClick={inAppClick(navigate, "/tracks/t01-the-game")}
                >
                  Go to Track 1
                </Link>
              </p>
            </>
          ) : (
            <>
              <p className="mt-2 text-body">{LIST_BODY}</p>
              {next ? (
                <div className="mt-6">
                  <Button
                    variant="primary"
                    data-primary=""
                    className="h-auto w-full min-w-0 whitespace-normal break-words py-2 text-center min-[480px]:w-auto"
                    onClick={() => navigate(oneClipHref(next))}
                  >
                    {ONE_CLIP}
                  </Button>
                  {intro ? (
                    <p data-intro-line="" className="mt-2 text-ink-muted text-label">
                      New here? The short lesson{" "}
                      <Link href={introHref} onClick={inAppClick(navigate, introHref)}>
                        {`“${intro.title}”`}
                      </Link>{" "}
                      shows how it works.
                    </p>
                  ) : null}
                </div>
              ) : null}
              <section className="mt-8">
                <h2 className={H2}>{LEVEL_HEADING}</h2>
                <RowList label={LEVEL_HEADING}>
                  {rows.map((row) => {
                    const played = Object.hasOwn(lastPlayed, row.id);
                    return (
                      <ListRow
                        key={row.id}
                        to={`/watch-gym/${row.id}`}
                        title={row.title}
                        meta={row.line}
                        badges={played ? <Badge kind="done">Played</Badge> : null}
                        description={played ? undefined : NOT_PLAYED}
                      />
                    );
                  })}
                </RowList>
                <p className="mt-4 text-ink-muted text-label">{LATER_LEVELS}</p>
              </section>
              <p className="mt-6">
                <Link
                  variant="standalone"
                  href={OWN_CLIP_HREF}
                  onClick={inAppClick(navigate, OWN_CLIP_HREF)}
                >
                  {OWN_CLIP_LINK}
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
      <ShellFooter />
    </>
  );
}

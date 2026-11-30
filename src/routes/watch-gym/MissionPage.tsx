// `/watch-gym/:missionId` (08-08, UI-SPEC "Watch Gym player", D-31..D-33): one Watch Gym clip. The
// loader checks the id against the build's mission list before anything else: an id from the address
// bar is only compared with known ids and never used to build a path or an import (T-08-18); an
// unknown one goes to the Watch Gym list with a status line. It then reads which clips were played
// (the progress store) and loads the lazy mission chunk. It never throws: a store that cannot be
// read is "nothing played", a chunk that fails to load is the clip data error panel.
import { useRef, useState } from "react";
import { type LoaderFunctionArgs, redirect, useLoaderData } from "react-router";
import { AppBar } from "../../ui/shell/AppBar.tsx";
import { Breadcrumb } from "../../ui/shell/Breadcrumb.tsx";
import { ShellFooter } from "../../ui/shell/ShellFooter.tsx";
import { StatusPanel } from "../../ui/shell/StatusPanel.tsx";
import { usePageTitle } from "../../ui/shell/usePageTitle.ts";
import { CLIP_ERROR_BODY, CLIP_ERROR_HEADING } from "../../watch-gym/ClipStage.tsx";
import {
  contextLine,
  isMissionId,
  loadMissions,
  type MissionEntry,
  missionById,
  UNKNOWN_MISSION_HREF,
} from "../../watch-gym/missions.ts";
import { lastPlayedClips } from "../../watch-gym/played.ts";
import { WatchGymPlayer } from "../../watch-gym/WatchGymPlayer.tsx";
import { SHELL_H1, SHELL_MAIN } from "../tracks/layout.tsx";

export const WATCH_GYM = "Watch Gym";

export interface MissionPageData {
  /** Null when the mission chunk did not load. */
  mission: MissionEntry | null;
  /** True when an attempt for this clip is already stored. */
  played: boolean;
  /** When each clip was last played (ISO instant of its latest attempt), for "Next clip". */
  lastPlayed: Record<string, string>;
}

export async function loader({ params }: LoaderFunctionArgs) {
  const id = params.missionId;
  if (!isMissionId(id)) return redirect(UNKNOWN_MISSION_HREF);
  const lastPlayed = await lastPlayedClips();
  const played = Object.hasOwn(lastPlayed, id);
  try {
    const mission = missionById(await loadMissions(), id) ?? null;
    return { mission, played, lastPlayed } satisfies MissionPageData;
  } catch {
    return { mission: null, played, lastPlayed } satisfies MissionPageData;
  }
}

export default function MissionPage() {
  const { mission, played, lastPlayed } = useLoaderData() as MissionPageData;
  const heading = useRef<HTMLHeadingElement>(null);
  // True while the learner's own file of this moment is playing (the context line says so).
  const [ownFile, setOwnFile] = useState<string | null>(null);
  const clip = mission?.clip ?? null;
  const title = clip ? clip.match.scoreline : (mission?.title ?? WATCH_GYM);
  usePageTitle(title, { heading });

  return (
    <>
      <AppBar current="watch-gym" />
      <main id="content" tabIndex={-1} className={SHELL_MAIN}>
        <div className="max-w-320" data-played={played ? "true" : "false"}>
          <Breadcrumb
            className="mb-4"
            items={[{ label: WATCH_GYM, href: "/watch-gym" }, { label: mission?.title ?? title }]}
          />
          <h1 ref={heading} tabIndex={-1} className={SHELL_H1}>
            {title}
          </h1>
          {mission && clip ? (
            <p data-clip-context="" className="mt-2 text-label text-ink-muted">
              {contextLine(mission, clip, ownFile === mission.id)}
            </p>
          ) : null}
          <div className="mt-8">
            {mission ? (
              // Keyed by mission, so "Next clip" starts the next clip fresh.
              <WatchGymPlayer
                key={mission.id}
                mission={mission}
                mode="page"
                lastPlayed={new Map(Object.entries(lastPlayed))}
                onLocalChange={(name) => setOwnFile(name === null ? null : mission.id)}
              />
            ) : (
              <StatusPanel tone="danger" heading={CLIP_ERROR_HEADING} body={CLIP_ERROR_BODY} />
            )}
          </div>
        </div>
      </main>
      <ShellFooter />
    </>
  );
}

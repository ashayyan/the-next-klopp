import type { RouteObject } from "react-router";
import RouteError from "./routes/route-error.tsx";

export interface BuildRoutesOptions {
  /** True only in the dev server build. `/dev/*` holds agent and draft routes and never ships to study. */
  includeDev: boolean;
}

// URL surface: `/` (home, 06-15: loader with the progress snapshot), `/learn/:lessonId` (both builds; the lessons each build includes are chosen
// at build time in virtual:tnk-lessons), `/dev`, `/dev/pitch`, `/dev/review-fixture`,
// `/dev/directions` and `/dev/directions/:id/:screen`, `/dev/gallery` and `/dev/gallery/:primitiveId`
// (dev only) and the catch-all not-found route. `/tracks`, `/tracks/:trackId`,
// `/tracks/:trackId/:chapterId` and `/whats-new` are the browse pages (05-17); `/progress` (06-03) holds
// the learner's data and backup; `/review` (06-12) is today's capped review queue; `/session` (06-16) is the one-tap short session; `/start/placement/:partId` (07-05) is one placement part of Start here; `/roles` (07-12) is the Role Map; `/goals` (07-14) is the learner's goals page; `/watch-gym` (08-13) is the Watch Gym list and `/watch-gym/own-clip` (08-18) is the learner's own-clip practice page, declared before `/watch-gym/:missionId` (08-08), one Watch Gym clip; `/tracks/:trackId/:partId/chapters/:chapterEndId/wrap` (08-22) is a chapter's wrap-up.
// Every route gets the same `ErrorBoundary` (05-UI-SPEC "Not-found and app error"), so a thrown
// error or a failed lazy chunk never leaves the learner on a blank page.
export function buildRoutes({ includeDev }: BuildRoutesOptions): RouteObject[] {
  const routes: RouteObject[] = [
    {
      path: "/",
      // The loader reads the progress snapshot (the one primary action and the recap) before the
      // first render.
      lazy: async () => {
        const mod = await import("./routes/home.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/learn/:lessonId",
      // One import supplies the loader (the saved screen, read before the first render), the
      // component and the revalidation rule.
      lazy: async () => {
        const mod = await import("./routes/learn/LessonPage.tsx");
        return {
          loader: mod.loader,
          shouldRevalidate: mod.shouldRevalidate,
          Component: mod.default,
        };
      },
    },
    {
      path: "/tracks",
      // The loader reads finished lessons and cards for the row badges and rings (06-17).
      lazy: async () => {
        const mod = await import("./routes/tracks/TracksPage.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/tracks/:trackId",
      // The loader reads the lesson progress and the placement row, for Track 0 only (07-16).
      lazy: async () => {
        const mod = await import("./routes/tracks/TrackPage.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/tracks/:trackId/:chapterId",
      lazy: async () => {
        const mod = await import("./routes/tracks/ChapterPage.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/tracks/:trackId/:partId/chapters/:chapterEndId/wrap",
      // The chapter wrap-up (08-22, D-21). The loader reads the chapters chunk, the finished wrap-ups, the
      // saved notes and the mission chunk, so the saved text is there with the first render.
      lazy: async () => {
        const mod = await import("./routes/tracks/WrapPage.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/progress",
      // The loader reads the backup lines before the first render; the page revalidates it after an
      // export or an import.
      lazy: async () => {
        const mod = await import("./routes/progress/ProgressPage.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/review",
      // The loader reads (or builds) the learner day's queue before the first render.
      lazy: async () => {
        const mod = await import("./routes/review/ReviewPage.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/session",
      // The loader picks what the short session holds (D-36) before the first render; `?end=1` is the end view.
      lazy: async () => {
        const mod = await import("./routes/session/SessionPage.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/start/placement",
      // The Start here intro (07-05): the four parts and one primary. It reads the placement row after the first render.
      lazy: async () => ({
        Component: (await import("./routes/start/PlacementIntro.tsx")).default,
      }),
    },
    {
      path: "/start/placement/map",
      // The starting-point map (07-05): read-only, derived from the stored cells on every read.
      lazy: async () => ({
        Component: (await import("./routes/start/PlacementMap.tsx")).default,
      }),
    },
    {
      path: "/start/placement/:partId",
      // One placement part (07-05). The loader reads the placement row before the first render, and the
      // route imports the lazy virtual:tnk-start module, so no placement string reaches the shell chunk.
      lazy: async () => {
        const mod = await import("./routes/start/PlacementPart.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/roles",
      // The Role Map (07-12): the org chart of the 15 roles and their cards. It reads the goals row after the first render
      // and imports the lazy virtual:tnk-start module, so no role string reaches the shell chunk.
      lazy: async () => ({
        Component: (await import("./routes/roles/RolesPage.tsx")).default,
      }),
    },
    {
      path: "/goals",
      // The goals page (07-14): it reads the goals row and the PFSA answer after the first render (the fields are disabled until
      // then) and imports the lazy virtual:tnk-start module through the role titles, so no goals string reaches the shell chunk.
      lazy: async () => ({
        Component: (await import("./routes/goals/GoalsPage.tsx")).default,
      }),
    },
    {
      path: "/watch-gym",
      // The Watch Gym list (08-13). The loader reads the played clips and the intro lesson's progress,
      // and loads the lazy mission chunk, so no mission text reaches the shell chunk.
      lazy: async () => {
        const mod = await import("./routes/watch-gym/WatchGymPage.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/watch-gym/own-clip",
      // Practise with your own clip (08-18, D-30). No loader: the page reads nothing, and the file is the
      // learner's own and stays on this computer. A fixed segment, declared before `:missionId`, so
      // "own-clip" is never taken for a mission id.
      lazy: async () => ({
        Component: (await import("./routes/watch-gym/OwnClipPage.tsx")).default,
      }),
    },
    {
      path: "/watch-gym/:missionId",
      // One Watch Gym clip (08-08). The loader compares the id with the build's mission ids, reads the
      // played clips and loads the lazy mission chunk, so no mission text reaches the shell chunk.
      lazy: async () => {
        const mod = await import("./routes/watch-gym/MissionPage.tsx");
        return { loader: mod.loader, Component: mod.default };
      },
    },
    {
      path: "/whats-new",
      lazy: async () => ({
        Component: (await import("./routes/whats-new.tsx")).default,
      }),
    },
  ];

  // The `import.meta.env.DEV` check lets the production build drop the dev chunk entirely.
  if (includeDev && import.meta.env.DEV) {
    routes.push({
      path: "/dev",
      lazy: async () => ({
        Component: (await import("./routes/dev.tsx")).default,
      }),
    });
    routes.push({
      path: "/dev/pitch",
      lazy: async () => ({
        Component: (await import("./routes/dev-pitch.tsx")).default,
      }),
    });
    routes.push({
      path: "/dev/review-fixture",
      lazy: async () => ({
        Component: (await import("./routes/dev-review-fixture.tsx")).default,
      }),
    });
    // The picked direction's two reference screens (ADR 0010); the other two live in git history.
    routes.push({
      path: "/dev/directions",
      lazy: async () => ({
        Component: (await import("./routes/dev-directions.tsx")).DirectionsIndex,
      }),
    });
    routes.push({
      path: "/dev/directions/:id/:screen",
      lazy: async () => ({
        Component: (await import("./routes/dev-directions.tsx")).DirectionScreen,
      }),
    });
    // Component gallery (DSGN-04): every primitive and interaction with its states, at 3 widths.
    routes.push({
      path: "/dev/gallery",
      lazy: async () => ({
        Component: (await import("./routes/dev-gallery.tsx")).GalleryIndex,
      }),
    });
    routes.push({
      path: "/dev/gallery/:primitiveId",
      lazy: async () => ({
        Component: (await import("./routes/dev-gallery.tsx")).GalleryPrimitive,
      }),
    });
  }

  routes.push({
    path: "*",
    lazy: async () => ({
      Component: (await import("./routes/not-found.tsx")).default,
    }),
  });

  return routes.map((route) => ({ ...route, ErrorBoundary: RouteError }));
}

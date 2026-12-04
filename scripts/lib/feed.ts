// What's new build feed helpers (FEED-01, threat T-14-01): the route table as the validator and the
// feed script see it, and the check that a feed `href` is one of the app's own routes. The route
// table is read from the text of src/routes.ts (a Node script cannot import its `.tsx` pages): every
// route there is a literal `path: "..."`. Dev routes and the catch-all never count, so a feed link
// can never point at a page that is absent from the study build. Erasable TypeScript only.

/** The route patterns of the study build, such as `/learn/:lessonId`, in file order. */
export function routePatterns(routesSource: string): string[] {
  const out: string[] = [];
  for (const match of routesSource.matchAll(/\bpath:\s*"([^"]+)"/g)) {
    const pattern = match[1] ?? "";
    if (pattern === "*" || pattern === "/dev" || pattern.startsWith("/dev/")) continue;
    if (!out.includes(pattern)) out.push(pattern);
  }
  return out;
}

/** The path of an internal href, without its query and fragment. */
export function hrefPath(href: string): string {
  return href.split(/[?#]/)[0] ?? "";
}

/** True when `href` is an internal path and its path matches one of the route patterns. */
export function hrefIsRoute(href: string, patterns: readonly string[]): boolean {
  if (!href.startsWith("/") || href.startsWith("//") || href.includes("\\")) return false;
  const segments = hrefPath(href).split("/");
  return patterns.some((pattern) => {
    const wanted = pattern.split("/");
    if (wanted.length !== segments.length) return false;
    return wanted.every((part, i) => {
      const got = segments[i] ?? "";
      return part.startsWith(":") ? got.length > 0 : part === got;
    });
  });
}

/** What the validator checks a feed entry against: the study routes and the atom ids of the roadmap. */
export interface FeedRefs {
  routes: string[];
  atomIds: string[];
}

// The ports a fixtures build is served on for tests, with no imports so the Node-side walker config
// (playwright.walker.config.ts) can read it: the walker (4174 by default), the screen review (4175,
// or 4176 when it is moved) and a walker moved off 4174 with `WALKER_PORT` so parallel worktrees never
// test each other's build (13-01): 4174 to 4189. The learner's own databases live on 5173 and 4173
// (ADR 0005); a fixtures build opened there must never seed them or freeze their clock (WR-C01).
export const WALKER_PORTS: ReadonlySet<string> = new Set(
  Array.from({ length: 16 }, (_, i) => String(4174 + i)),
);

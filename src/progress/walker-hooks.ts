// tnk walker hooks: fixtures build only
// Seed and clock hooks for the lesson walker and the screen review (D-07). `main.tsx` loads this
// module with `import()` only when `import.meta.env.VITE_INCLUDE_FIXTURES === "1"`, a build-time
// constant, so the study and Vercel builds drop the branch and never contain this code;
// `scripts/check-bundle.ts` fails the build if the marker on the first line ever reaches them
// (FIXTURES_ONLY_MARKERS, rule `fixture-leak`, T-06-12).
//
//   ?tnk-profile=<name>   replace the stored progress with tests/walker/profiles/<name>.json
//   ?tnk-now=<ISO>        fix the clock of every progress module at that instant
//
// Seeding goes through the real import path (`parseImport` then `applyImport`), so a profile the
// walker can load is a profile the learner could import. Both parameters are removed from the
// address with `history.replaceState`, so a reload does not seed again; the fixed time is kept in
// `sessionStorage` for the tab, so later navigations in the same tab keep the date. When the hooks
// are done the root element gets `data-walker-ready="true"`; the app renders only after that.
import { setNowForWalker } from "./clock.ts";

/** The text `scripts/lib/bundle.ts` looks for in a built chunk; the warnings below keep it in the bundle. */
export const WALKER_HOOKS_MARKER = "tnk walker hooks: fixtures build only";

/**
 * The ports a fixtures build is served on for tests: the walker (4174) and the screen review (4175, or
 * 4176 when it is moved). The learner's own databases live on 5173 and 4173 (ADR 0005); a fixtures build
 * opened there must never seed them or freeze their clock (WR-C01).
 */
export const WALKER_PORTS: ReadonlySet<string> = new Set(["4174", "4175", "4176"]);

const NOW_KEY = "tnk:walker-now";
const PROFILE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const PROFILES = import.meta.glob("../../tests/walker/profiles/*.json", {
  query: "?raw",
  import: "default",
}) as Record<string, () => Promise<string>>;

/** Fix the clock from the address or, for a later page of the same tab, from `sessionStorage`. */
function applyClock(requested: string | null): void {
  let stored: string | null = null;
  try {
    stored = sessionStorage.getItem(NOW_KEY);
  } catch {
    // No sessionStorage: the clock only follows the address.
  }
  const value = requested ?? stored;
  if (!value) return;
  const at = new Date(value);
  if (Number.isNaN(at.getTime())) {
    console.warn(`${WALKER_HOOKS_MARKER}: ignored an invalid tnk-now value`);
    return;
  }
  setNowForWalker(at);
  try {
    sessionStorage.setItem(NOW_KEY, at.toISOString());
  } catch {
    // Not kept for the tab; the address still set the clock for this page.
  }
}

async function seed(name: string): Promise<void> {
  const load = PROFILE_NAME.test(name)
    ? PROFILES[`../../tests/walker/profiles/${name}.json`]
    : undefined;
  if (!load) {
    console.warn(`${WALKER_HOOKS_MARKER}: unknown profile "${name}"; nothing was seeded`);
    return;
  }
  const text = await load();
  const { applyImport, parseImport } = await import("./export.ts");
  const parsed = await parseImport({ size: text.length, text: async () => text });
  if (!parsed.ok) {
    console.warn(`${WALKER_HOOKS_MARKER}: profile "${name}" was refused (${parsed.reason})`);
    return;
  }
  await applyImport(parsed.data);
}

/** Apply `?tnk-now=` and `?tnk-profile=`, then take both out of the address. */
export async function applyWalkerHooks(location: Location): Promise<void> {
  // Before the clock and the seed: on any other origin the hooks are off and the page opens as it is.
  if (!WALKER_PORTS.has(location.port)) {
    console.warn(`${WALKER_HOOKS_MARKER}: hooks are off on this origin`);
    document.documentElement.dataset.walkerReady = "true";
    return;
  }
  const url = new URL(location.href);
  const requestedNow = url.searchParams.get("tnk-now");
  const profile = url.searchParams.get("tnk-profile");
  applyClock(requestedNow);
  if (profile !== null) await seed(profile);
  if (requestedNow !== null || profile !== null) {
    url.searchParams.delete("tnk-now");
    url.searchParams.delete("tnk-profile");
    history.replaceState(history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }
  // The page's `load` event does not wait for the seeding above, so a walker test waits for this.
  document.documentElement.dataset.walkerReady = "true";
}

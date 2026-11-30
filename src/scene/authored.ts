// The lazy loader of authored scenes (08-17, D-06, ADR 0024). A Law illustration (a restart
// position, an offside line) lives in content/scenes/<id>.json, never in public/data, so it has no
// catalog entry and no dataRef. A lesson names it as `authored:<id>`; this module turns that name
// into a parsed Scene through `virtual:tnk-authored-scenes`, whose loaders exist only for scenes an
// included lesson names. Nothing here is imported by the shell: the data layer loads this file with a
// dynamic import, so the scene schema stays out of the shell chunk. Never throws.
import type { Scene } from "./schema.ts";
import { parseScene } from "./validate.ts";

/** The reference form a lesson uses: `authored:` and the kebab-case id of a file in content/scenes/. */
export const AUTHORED_PREFIX = "authored:";
const AUTHORED_REF = /^authored:([a-z0-9]+(?:-[a-z0-9]+)*)$/;

/** The scene id of an `authored:<id>` reference, or `null` for any other string. */
export function authoredSceneId(ref: string): string | null {
  return AUTHORED_REF.exec(ref)?.[1] ?? null;
}

/** One lazy loader per authored scene an included lesson names (the module `virtual:tnk-authored-scenes`). */
export type AuthoredLoaders = Readonly<Record<string, () => Promise<{ default: unknown }>>>;

/** The result shape of the data layer (`DataResult`), with the parsed scene as the value. */
export type AuthoredResult =
  | { status: "ready"; value: Scene }
  | { status: "missing" }
  | { status: "invalid"; message: string };

async function builtLoaders(): Promise<AuthoredLoaders> {
  return (await import("virtual:tnk-authored-scenes")).scenes;
}

/**
 * Loads and checks one authored scene by id. `missing` when this build has no such scene (no included
 * lesson names it); `invalid` when the module fails to load or the scene breaks the Scene schema.
 */
export async function loadAuthoredScene(
  id: string,
  loaders?: AuthoredLoaders,
): Promise<AuthoredResult> {
  try {
    const table = loaders ?? (await builtLoaders());
    const load = Object.hasOwn(table, id) ? table[id] : undefined;
    if (!load) return { status: "missing" };
    const parsed = parseScene((await load()).default);
    if (!parsed.ok) {
      const first = parsed.issues[0];
      return {
        status: "invalid",
        message: `Authored scene “${id}” is not a valid scene${first ? ` (${first.path}: ${first.message})` : ""}.`,
      };
    }
    return { status: "ready", value: parsed.scene };
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    return { status: "invalid", message: `Authored scene “${id}” did not load: ${reason}.` };
  }
}

/** Loads the scene an `authored:<id>` reference names. */
export async function loadAuthoredRef(
  ref: string,
  loaders?: AuthoredLoaders,
): Promise<AuthoredResult> {
  const id = authoredSceneId(ref);
  if (id === null) return { status: "invalid", message: `“${ref}” is not an authored scene ref.` };
  return loadAuthoredScene(id, loaders);
}

// The reconstruction file of a Watch Gym clip (08-08, UI-SPEC E11): fetched from /data/ by its catalog
// path, its bytes checked against the catalog's sha256, then parsed with the Scene v1 schema. A file
// that is missing, changed, not JSON or not a scene is one state, "error", which the clip stage shows
// as "The clip data didn’t load" with the `npm run data` next step. Never throws (T-05-31 pattern).
import { useEffect, useState } from "react";
import type { Scene } from "../scene/schema.ts";
import { parseScene } from "../scene/validate.ts";

export type ClipSceneState =
  | { status: "loading" }
  | { status: "ready"; scene: Scene }
  | { status: "error" };

export type FetchBytes = (path: string) => Promise<Response>;

/** Lower-case hex sha256 of the bytes (Web Crypto: localhost and https are secure contexts). */
export async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** A catalog path is `<dataset>/<version>/<file>.json` with no `.` or `..` segment. */
export function safeDataPath(path: string): boolean {
  const parts = path.split("/");
  return (
    parts.length >= 3 &&
    parts.every((p) => /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(p) && p !== "." && p !== "..") &&
    path.endsWith(".json")
  );
}

/** Load, check and parse one clip file. `fetchImpl` is injected so tests need no network. */
export async function loadClipScene(
  path: string,
  sha256: string,
  fetchImpl: FetchBytes,
): Promise<Exclude<ClipSceneState, { status: "loading" }>> {
  if (!safeDataPath(path)) return { status: "error" };
  try {
    const response = await fetchImpl(`/data/${path}`);
    if (!response.ok) return { status: "error" };
    const bytes = await response.arrayBuffer();
    if ((await sha256Hex(bytes)) !== sha256.toLowerCase()) return { status: "error" };
    const parsed = parseScene(JSON.parse(new TextDecoder().decode(bytes)));
    return parsed.ok ? { status: "ready", scene: parsed.scene } : { status: "error" };
  } catch {
    return { status: "error" };
  }
}

type Settled = Exclude<ClipSceneState, { status: "loading" }>;

// One request per clip file per page load: "Watch it again" and a second mission on the same scene reuse it.
const cache = new Map<string, Promise<Settled>>();

/**
 * The cached result of `key`, loading it on the first ask. A result of "error" is dropped from the
 * cache when it arrives, so a one-off failed request is tried again on the next ask instead of
 * poisoning every later clip of the same scene (IN-07).
 */
export function loadOnce(
  store: Map<string, Promise<Settled>>,
  key: string,
  load: () => Promise<Settled>,
): Promise<Settled> {
  const hit = store.get(key);
  if (hit) return hit;
  const pending = load();
  store.set(key, pending);
  void pending.then((result) => {
    if (result.status === "error" && store.get(key) === pending) store.delete(key);
  });
  return pending;
}

/** The state of a clip file in a component: loading first, then ready or error. */
export function useClipScene(path: string, sha256: string): ClipSceneState {
  const [state, setState] = useState<ClipSceneState>({ status: "loading" });
  useEffect(() => {
    let live = true;
    setState({ status: "loading" });
    const key = `${path}#${sha256}`;
    const pending = loadOnce(cache, key, () =>
      loadClipScene(path, sha256, (input) => fetch(input)),
    );
    pending.then((result) => {
      if (live) setState(result);
    });
    return () => {
      live = false;
    };
  }, [path, sha256]);
  return state;
}

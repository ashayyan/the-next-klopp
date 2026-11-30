// Runtime reads of versioned pipeline outputs for lessons (05-09): a data-bound `<Stat>` and a
// `<Visual scene>` name a file as `<dataset>/<version>/<file>`, optionally `#<JSON Pointer>`. A scene
// may also be named `authored:<id>`, a Law illustration that useDataRef loads from its own lazy module.
// Only refs matching the lesson spec's data-ref pattern are fetched, always under `/data/`, and the
// response must be JSON (a missing file on a SPA host answers 200 with the HTML page). Never throws:
// every failure is a status the component can draw (threat T-05-31).
import { useEffect, useState } from "react";
import { dataRef as dataRefSchema } from "../schemas/lesson.ts";

export type FetchLike = (input: string) => Promise<Response>;

export type DataResult =
  | { status: "ready"; value: unknown }
  | { status: "missing" }
  | { status: "invalid"; message: string }
  | { status: "error"; message: string };

export type DataState = { status: "loading" } | DataResult;

/** The file part and the JSON Pointer of a ref, or `null` when the file part breaks the pattern. */
export function splitDataRef(ref: string): { file: string; pointer: string } | null {
  const at = ref.indexOf("#");
  const file = at === -1 ? ref : ref.slice(0, at);
  const pointer = at === -1 ? "" : ref.slice(at + 1);
  if (!dataRefSchema.safeParse(file).success) return null;
  // The pattern allows dots in the file name; a `..` segment could still climb out of /data/.
  if (file.split("/").some((segment) => segment === "." || segment === "..")) return null;
  return { file, pointer };
}

/** RFC 6901: "" is the whole document; "/a/0" walks objects and array indexes; ~1 is "/", ~0 "~". */
export function resolvePointer(
  doc: unknown,
  pointer: string,
): { found: true; value: unknown } | { found: false } {
  if (pointer === "") return { found: true, value: doc };
  if (!pointer.startsWith("/")) return { found: false };
  let current: unknown = doc;
  for (const raw of pointer.slice(1).split("/")) {
    const token = raw.replaceAll("~1", "/").replaceAll("~0", "~");
    if (Array.isArray(current)) {
      if (!/^(0|[1-9]\d*)$/.test(token)) return { found: false };
      const index = Number(token);
      if (index >= current.length) return { found: false };
      current = current[index];
    } else if (typeof current === "object" && current !== null && Object.hasOwn(current, token)) {
      current = (current as Record<string, unknown>)[token];
    } else {
      return { found: false };
    }
  }
  return { found: true, value: current };
}

/** Fetch `/data/<file>` and read it as JSON. */
async function fetchDataFile(file: string, fetchImpl: FetchLike): Promise<DataResult> {
  const path = `/data/${file}`;
  let response: Response;
  try {
    response = await fetchImpl(path);
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    return { status: "error", message: `Could not fetch ${path}: ${reason}.` };
  }
  if (response.status === 404) return { status: "missing" };
  if (!response.ok) return { status: "error", message: `${path} answered ${response.status}.` };
  const type = response.headers.get("content-type") ?? "";
  if (!type.toLowerCase().includes("json")) {
    return { status: "invalid", message: `${path} did not return JSON (“${type || "none"}”).` };
  }
  try {
    return { status: "ready", value: await response.json() };
  } catch {
    return { status: "invalid", message: `${path} returned JSON that could not be read.` };
  }
}

function applyPointer(result: DataResult, pointer: string): DataResult {
  if (result.status !== "ready") return result;
  const found = resolvePointer(result.value, pointer);
  return found.found
    ? { status: "ready", value: found.value }
    : { status: "invalid", message: `No value at “${pointer}”.` };
}

/** Load the value a data ref names. `fetchImpl` is injected so tests need no network. */
export async function loadDataRef(ref: string, fetchImpl: FetchLike): Promise<DataResult> {
  const parts = splitDataRef(ref);
  if (!parts) return { status: "invalid", message: `“${ref}” is not a data ref.` };
  return applyPointer(await fetchDataFile(parts.file, fetchImpl), parts.pointer);
}

// One request per file per page load: a stat and a scene on the same file share it, and moving
// back to a screen does not refetch.
const fileCache = new Map<string, Promise<DataResult>>();

function cachedLoad(ref: string): Promise<DataResult> {
  // `authored:<id>` (08-17, ADR 0024) is a Law illustration from content/scenes, not a file under
  // /data/. Its loader is a dynamic import, so the shell never carries the scene schema.
  if (ref.startsWith("authored:")) {
    return import("../scene/authored.ts").then((m) => m.loadAuthoredRef(ref));
  }
  const parts = splitDataRef(ref);
  if (!parts) return Promise.resolve({ status: "invalid", message: `“${ref}” is not a data ref.` });
  let pending = fileCache.get(parts.file);
  if (!pending) {
    pending = fetchDataFile(parts.file, (input) => fetch(input));
    fileCache.set(parts.file, pending);
  }
  return pending.then((result) => applyPointer(result, parts.pointer));
}

/** The state of a data ref in a component: loading first, then the settled result. */
export function useDataRef(ref: string | undefined): DataState | null {
  const [state, setState] = useState<DataState | null>(() =>
    ref === undefined ? null : { status: "loading" },
  );
  useEffect(() => {
    if (ref === undefined) {
      setState(null);
      return;
    }
    let live = true;
    setState({ status: "loading" });
    cachedLoad(ref).then((result) => {
      if (live) setState(result);
    });
    return () => {
      live = false;
    };
  }, [ref]);
  return state;
}

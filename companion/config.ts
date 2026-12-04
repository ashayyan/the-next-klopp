// Companion configuration (ADR 0030, CONTEXT D-01..D-04). Fixed port, loopback bind, the default
// origin allowlist and the environment overrides. Dependency-free, erasable TypeScript, run by node.
import { homedir } from "node:os";
import { join } from "node:path";

/** The one port Libero listens on. The CSP in vercel.json names it, so it never moves at runtime. */
export const BUDDY_PORT = 47600;
/** Loopback only: the service is never reachable from the LAN (T-17-08). */
export const BUDDY_BIND = "127.0.0.1";
export const BUDDY_NAME = "libero";
export const BUDDY_VERSION = "0.1.0";
export const DEFAULT_MODEL = "gemma4:12b";
export const DEFAULT_OLLAMA_HOST = "http://127.0.0.1:11434";

/** The study and dev servers (5173, 4173) and the walker ports (4174 to 4176), on both loopback names. */
export const DEFAULT_ORIGINS: readonly string[] = [5173, 4173, 4174, 4175, 4176].flatMap((port) => [
  `http://localhost:${port}`,
  `http://127.0.0.1:${port}`,
]);

export interface CompanionConfig {
  port: number;
  ollamaHost: string;
  model: string;
  origins: string[];
  home: string;
}

/**
 * One origin as the browser sends it (`scheme://host[:port]`, no path), or null. `*`, `null` and
 * anything with a path, query or credentials are refused, so a typo in BUDDY_ORIGINS cannot open
 * the service to every site.
 */
export function normaliseOrigin(value: string): string | null {
  const text = value.trim();
  if (text === "" || text === "*" || text === "null") return null;
  try {
    const url = new URL(text);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username !== "" || url.password !== "") return null;
    if (url.hostname.includes("*")) return null;
    if (url.pathname !== "/" || url.search !== "" || url.hash !== "") return null;
    if (text.replace(/\/$/, "") !== url.origin) return null;
    return url.origin;
  } catch {
    return null;
  }
}

/** Origins from a comma-separated list; the refused ones are returned apart so the CLI can say so. */
export function parseOrigins(list: string | undefined): { ok: string[]; refused: string[] } {
  const ok: string[] = [];
  const refused: string[] = [];
  for (const part of (list ?? "").split(",")) {
    if (part.trim() === "") continue;
    const origin = normaliseOrigin(part);
    if (origin === null) refused.push(part.trim());
    else ok.push(origin);
  }
  return { ok, refused };
}

/**
 * `OLLAMA_HOST` read the way Ollama reads it: a bare `host` or `host:port` (Ollama's own form, port
 * 11434 when absent) or a full http(s) URL (its scheme's default port when absent). The bind-all
 * addresses `0.0.0.0` and `::`, which learners set to expose Ollama, mean this machine: a client
 * cannot connect to them on Windows, so they become 127.0.0.1. No trailing slash.
 */
export function normaliseOllamaHost(value: string | undefined): string {
  const text = (value ?? "").trim();
  if (text === "") return DEFAULT_OLLAMA_HOST;
  const hasScheme = /^https?:\/\//i.test(text);
  let url: URL;
  try {
    url = new URL(hasScheme ? text : `http://${text}`);
  } catch {
    return DEFAULT_OLLAMA_HOST;
  }
  if (!hasScheme && url.port === "") url.port = "11434";
  if (url.hostname === "0.0.0.0" || url.hostname === "[::]") url.hostname = "127.0.0.1";
  return `${url.origin}${url.pathname}`.replace(/\/+$/, "");
}

/** The data folder: BUDDY_HOME, else `%USERPROFILE%\.klopp-companion` (never inside the repo). */
export function homeDirFrom(env: NodeJS.ProcessEnv): string {
  const set = env.BUDDY_HOME?.trim();
  return set ? set : join(homedir(), ".klopp-companion");
}

export function configFromEnv(env: NodeJS.ProcessEnv = process.env): {
  config: CompanionConfig;
  refusedOrigins: string[];
} {
  const extra = parseOrigins(env.BUDDY_ORIGINS);
  const origins = [...new Set([...DEFAULT_ORIGINS, ...extra.ok])];
  return {
    config: {
      port: BUDDY_PORT,
      ollamaHost: normaliseOllamaHost(env.OLLAMA_HOST),
      model: env.BUDDY_MODEL?.trim() || DEFAULT_MODEL,
      origins,
      home: homeDirFrom(env),
    },
    refusedOrigins: extra.refused,
  };
}

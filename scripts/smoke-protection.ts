// Protection smoke (05-19, PLAT-03): proves a deployment URL is NOT served to an anonymous visitor.
//   npm run smoke:protection -- <url>… [--redact] [--out test-results/<file>.json]
// Sends a plain GET per URL with no cookie, no token and no automation header, and does not follow
// redirects. It never shells out to the Vercel CLI (that route can mint a protection bypass token).
// Exit 0 only when every URL is PROTECTED, 1 otherwise, 2 for bad arguments.
// Erasable TypeScript only so `node scripts/smoke-protection.ts` runs it.

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve } from "node:path";

export type Verdict = "PROTECTED" | "PUBLIC" | "NOT PROVEN";

export interface ProbeResponse {
  status: number;
  /** Header names compared case-insensitively. */
  headers: Record<string, string>;
  body: string;
}

export interface Classification {
  verdict: Verdict;
  reason: string;
}

/** The application-name meta that index.html carries; it tells the app page from a login page. */
const FINGERPRINT = /<meta\s+name=["']application-name["']\s+content=["']the-next-klopp["']/i;

const USAGE =
  "usage: npm run smoke:protection -- <url>… [--redact] [--out test-results/<file>.json]";

function header(headers: Record<string, string>, name: string): string | undefined {
  const wanted = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === wanted) return value;
  }
  return undefined;
}

function isVercelHost(location: string): boolean {
  let host: string;
  try {
    host = new URL(location).hostname.toLowerCase();
  } catch {
    return false;
  }
  return host === "vercel.com" || host.endsWith(".vercel.com");
}

/** A body marker of the Vercel Authentication page (its login link or nonce). */
const VERCEL_AUTH_BODY =
  /vercel\.com\/sso-api|_vercel_sso_nonce|log in to vercel|vercel authentication/i;

/**
 * True when a 401/403 came from Vercel Authentication (WR-07), not from a firewall, a proxy or
 * another host: Vercel's `server` and `x-vercel-id` headers, plus the SSO nonce cookie or a body
 * marker of the login page.
 */
export function isVercelAuthentication(res: ProbeResponse): boolean {
  const server = header(res.headers, "server") ?? "";
  if (!/^vercel$/i.test(server.trim()) || header(res.headers, "x-vercel-id") === undefined) {
    return false;
  }
  const cookie = header(res.headers, "set-cookie") ?? "";
  return /(?:^|[\s,;])_vercel_sso_nonce=/.test(cookie) || VERCEL_AUTH_BODY.test(res.body);
}

/**
 * Pure verdict for one response. The app fingerprint wins over any status: if the app page came
 * back, the URL is public. A 401/403 is proof only with Vercel Authentication evidence. A dead or
 * unknown URL is never proof of protection.
 */
export function classify(res: ProbeResponse): Classification {
  if (FINGERPRINT.test(res.body)) {
    return { verdict: "PUBLIC", reason: "the app page is served" };
  }
  if ((res.status === 401 || res.status === 403) && isVercelAuthentication(res)) {
    return { verdict: "PROTECTED", reason: String(res.status) };
  }
  if (res.status >= 300 && res.status < 400) {
    const location = header(res.headers, "location");
    if (location !== undefined && isVercelHost(location)) {
      return { verdict: "PROTECTED", reason: "redirect to Vercel login" };
    }
  }
  return { verdict: "NOT PROVEN", reason: String(res.status) };
}

export interface ProbeResult {
  url: string;
  verdict: Verdict;
  /** HTTP status, or the error message when no response came back. */
  returned: string;
  reason: string;
}

export interface Deps {
  fetch: (url: string, init?: RequestInit) => Promise<Response>;
  log: (line: string) => void;
  error: (line: string) => void;
}

const DEFAULT_DEPS: Deps = {
  fetch: (url, init) => fetch(url, init),
  log: (line) => console.log(line),
  error: (line) => console.error(line),
};

async function probe(url: string, deps: Deps): Promise<ProbeResult> {
  try {
    const res = await deps.fetch(url, {
      method: "GET",
      redirect: "manual",
      headers: { accept: "text/html" },
      signal: AbortSignal.timeout(15000),
    });
    const headers: Record<string, string> = {};
    res.headers.forEach((value, key) => {
      headers[key] = value;
    });
    const body = await res.text().catch(() => "");
    const verdict = classify({ status: res.status, headers, body });
    return { url, ...verdict, returned: String(res.status) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { url, verdict: "NOT PROVEN", returned: message, reason: message };
  }
}

function lineFor(result: ProbeResult): string {
  const { url, verdict, returned, reason } = result;
  if (verdict === "PROTECTED") {
    const note = reason === returned ? "" : ` (${reason})`;
    return `PROTECTED ${url} returned ${returned}${note}.`;
  }
  if (verdict === "PUBLIC") {
    return `PUBLIC ${url} returned ${returned} with the app page. Deployment Protection is not covering this URL. Set it to All Deployments with Vercel Authentication, then run this again.`;
  }
  return `NOT PROVEN ${url} returned ${returned}. A dead or unknown URL is not proof of protection; check the URL and run this again.`;
}

/**
 * The URL with its host hidden, and the query string and fragment dropped (IN-02): a share token
 * or `x-vercel-protection-bypass` value must not reach the log or the written results.
 */
function redactUrl(url: string): string {
  const u = new URL(url);
  const query = u.search === "" ? "" : "?<redacted>";
  return `${u.protocol}//<deployment>${u.pathname}${query}`;
}

interface Args {
  urls: string[];
  redact: boolean;
  out: string | null;
}

function parseArgs(argv: readonly string[]): Args | null {
  const urls: string[] = [];
  let redact = false;
  let out: string | null = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i] ?? "";
    if (arg === "--redact") redact = true;
    else if (arg === "--out") {
      const value = argv[i + 1];
      if (value === undefined) return null;
      out = value;
      i++;
    } else if (arg.startsWith("--")) return null;
    else {
      try {
        const u = new URL(arg);
        if (u.protocol !== "http:" && u.protocol !== "https:") return null;
      } catch {
        return null;
      }
      urls.push(arg);
    }
  }
  return urls.length === 0 ? null : { urls, redact, out };
}

/** Results are written under test-results/ only (git-ignored), never next to committed files. */
function isUnderTestResults(path: string): boolean {
  const rel = relative(resolve("test-results"), resolve(path));
  return rel !== "" && !rel.startsWith("..") && !isAbsolute(rel);
}

export async function main(argv: readonly string[], deps: Deps = DEFAULT_DEPS): Promise<number> {
  const args = parseArgs(argv);
  if (args === null) {
    deps.error(USAGE);
    return 2;
  }
  if (args.out !== null && !isUnderTestResults(args.out)) {
    deps.error("smoke:protection: --out must point inside test-results/");
    return 2;
  }

  const results: ProbeResult[] = [];
  for (const url of args.urls) results.push(await probe(url, deps));

  const shown = args.redact ? results.map((r) => ({ ...r, url: redactUrl(r.url) })) : results;
  for (const r of shown) deps.log(lineFor(r));
  const protectedCount = results.filter((r) => r.verdict === "PROTECTED").length;
  deps.log(`smoke:protection: ${protectedCount} of ${results.length} URLs protected.`);

  if (args.out !== null) {
    mkdirSync(dirname(resolve(args.out)), { recursive: true });
    writeFileSync(
      args.out,
      `${JSON.stringify({ checkedAt: new Date().toISOString(), results: shown }, null, 2)}\n`,
    );
  }
  return protectedCount === results.length ? 0 : 1;
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}

// The one link rule for lesson content (threat T-05-04), shared by the validator's link-scheme rule
// and the MDX `a` component that re-checks every link at render. A lesson link is `https:` or a
// root-relative path that stays on the app's origin. Pure. Erasable TypeScript only.

/** A made-up origin to resolve root-relative paths against; any non-app result leaves the app. */
const PROBE_ORIGIN = "https://app.invalid";

/** A C0 control character (tab, LF, CR and the rest) or DEL. */
const isControl = (code: number) => code <= 0x1f || code === 0x7f;

function hasControlOrSpace(text: string): boolean {
  for (const char of text) {
    if (isControl(char.codePointAt(0) ?? 0) || /\s/u.test(char)) return true;
  }
  return false;
}

/**
 * True for an `https:` URL or a root-relative path inside the app. Control characters and
 * whitespace inside the URL are refused outright: the WHATWG URL parser strips tab, LF and CR, so
 * `/\t/evil.example` would resolve to `https://evil.example/`. A root-relative path must also
 * resolve to the app's own origin, which rejects `//host` and `/\host`.
 */
export function isAllowedUrl(url: string): boolean {
  const trimmed = url.trim();
  if (hasControlOrSpace(trimmed)) return false;
  if (/^https:\/\//i.test(trimmed)) {
    try {
      return new URL(trimmed).protocol === "https:";
    } catch {
      return false;
    }
  }
  if (!trimmed.startsWith("/") || /^\/[\\/]/.test(trimmed)) return false;
  try {
    return new URL(trimmed, PROBE_ORIGIN).origin === PROBE_ORIGIN;
  } catch {
    return false;
  }
}

/** A root-relative app path (not `https:`), for in-app router navigation. */
export function isAppPath(url: string): boolean {
  return isAllowedUrl(url) && url.trim().startsWith("/");
}

/** A URL as printed in a message: control characters as `\uXXXX` escapes, not raw. */
export function printableUrl(url: string): string {
  let out = "";
  for (const char of url) {
    const code = char.codePointAt(0) ?? 0;
    out += isControl(code) ? `\\u${code.toString(16).padStart(4, "0")}` : char;
  }
  return out;
}

// Pure formatting for the claim components (05-UI-SPEC "Claim components and source chips"):
// registry dates in words, the registry type in words, the Recheck due test and stat values.
// No React, no Intl: the same string on every machine and in every test.

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})/;

/** "2026-11-27" (or an ISO timestamp) as "27 November 2026"; anything else is returned as given. */
export function formatIsoDate(iso: string): string {
  const match = ISO_DATE.exec(iso);
  if (!match) return iso;
  const month = MONTHS[Number(match[2]) - 1];
  if (month === undefined) return iso;
  return `${Number(match[3])} ${month} ${match[1]}`;
}

/** The registry `type` in words for the popover's Type row: "regulation" as "Regulation". */
export function typeInWords(type: string): string {
  const words = type.replace(/[-_]+/g, " ").trim();
  return words === "" ? type : `${words[0]?.toUpperCase()}${words.slice(1)}`;
}

/**
 * True when `asOf` is more than 12 months before `buildDate` (both YYYY-MM-DD): the rule may have
 * changed since it was checked, so the rule card shows "Recheck due".
 */
export function isRecheckDue(asOf: string, buildDate: string): boolean {
  const a = ISO_DATE.exec(asOf);
  const b = ISO_DATE.exec(buildDate);
  if (!a || !b) return false;
  const due = `${Number(a[1]) + 1}-${a[2]}-${a[3]}`;
  const build = `${b[1]}-${b[2]}-${b[3]}`;
  return build > due;
}

/** A leading hyphen-minus becomes the minus sign U+2212 (05-UI-SPEC "<Stat>"). */
export function withMinusSign(text: string): string {
  return text.replace(/^-/, "−");
}

/**
 * A stat value as shown: a number with `digits` decimals (when given), or the authored string;
 * negatives use U+2212. `null` when the value cannot be shown as a number.
 */
export function formatStatValue(value: unknown, digits?: string): string | null {
  const places = digits === undefined || digits === "" ? undefined : Number(digits);
  const fixed = (n: number) =>
    places !== undefined && Number.isInteger(places) && places >= 0 && places <= 6
      ? n.toFixed(places)
      : String(n);
  if (typeof value === "number") return Number.isFinite(value) ? withMinusSign(fixed(value)) : null;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value);
    return withMinusSign(Number.isFinite(n) && places !== undefined ? fixed(n) : value.trim());
  }
  return null;
}

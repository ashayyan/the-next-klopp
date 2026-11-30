// Role-card rules (T0-04, D-31..D-33). The Role Map's data is content, not code: the file
// content/roles/role-cards.json is checked once per validation (`runOnce`), whatever the lessons.
// `role-cards` holds the cases (every card id is a role of research/roles.json, each role has
// exactly one card, the tier of a card agrees with the 8 senior roles, a senior card has every
// field either as lines or as `notStated`, each reporting line points at a card or the board, the
// list of who reports to a role agrees with the cards' own lines, every line cites a registry
// source, the word limits); messages are the 07-UI-SPEC terminal copy. A file that breaks its
// schema is reported once, here. `role-cards-verified` gates status `shipped`: a verification.json
// from a verifier who is not the author, for the content as it is now, covering every stated or
// typical line, every claim supported, Opus as verifier (QA-01 pattern, T-07-13).
// Erasable TypeScript only.
import { isNotRead } from "../../../../src/schemas/contentVerification.ts";
import {
  type RoleCard,
  type RoleCards,
  roleCardsSchema,
  SENIOR_ROLE_IDS,
} from "../../../../src/schemas/roleCards.ts";
import { countWords } from "../../words.ts";
import {
  asLessonClaim,
  ROLE_CARD_CLAIM_FIELD_IDS,
  ROLE_CARD_CLAIM_FIELDS,
  roleCardsClaims,
  roleTitles,
} from "../contentClaims.ts";
import { contentFileSha256 } from "../contentHash.ts";
import { lineIn } from "./ids.ts";
import type { Issue, RoleCardsInput, RuleContext, RuleEntry } from "./index.ts";
import {
  bindingProblems,
  contentReadProblem,
  excerptProblems,
  OPUS,
  recordTimeProblems,
  registryExcerptSha,
  sameActor,
} from "./shippable.ts";

const FILE = "content/roles/role-cards.json";

/** 07-UI-SPEC "Lengths that keep the scale honest", in words. */
export const ROLE_CARD_LIMITS = { purpose: 30, responsibility: 15 } as const;

/** The target of a reporting line that is no role: the owners and board bar of the chart. */
export const BOARD = "board";

/** The fields a senior card must carry, each as lines or as `notStated`. */
const SENIOR_FIELDS = ["purpose", "responsibilities", "reportsTo", "reports", "decisions"] as const;

/** The first problem of a file that does not parse as a role-cards file, in plain words. */
export function schemaProblem(text: string): string {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return "it is not valid JSON";
  }
  const parsed = roleCardsSchema.safeParse(raw);
  if (parsed.success) return "it breaks the schema";
  const first = parsed.error.issues[0];
  const where = first?.path.join(".") ?? "";
  return `${where === "" ? "(root)" : where}: ${first?.message ?? "invalid"}`;
}

/** 1-based line of the `"id": "<id>"` of a card; 1 if absent. */
export function cardLine(text: string, id: string): number {
  const needle = `"id": ${JSON.stringify(id)}`;
  const at = text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .findIndex((l) => l.includes(needle));
  return at === -1 ? 1 : at + 1;
}

/** 1-based line of a card's `"<field>":` key, searched between its id line and the next card's; else the card's line. */
export function fieldLine(text: string, id: string, field: string): number {
  const start = cardLine(text, id);
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  for (let i = start; i < lines.length; i++) {
    const line = lines[i] as string;
    if (/^\s*"id":/.test(line)) break;
    if (new RegExp(`^\\s*"${field}"\\s*:`).test(line)) return i + 1;
  }
  return start;
}

function brokenFile(roleCards: RoleCardsInput): Issue {
  return {
    file: roleCards.file,
    line: 1,
    ruleId: "role-cards",
    message: `${FILE} does not match schemas/role-cards.schema.json: ${schemaProblem(roleCards.text)}. Fix the file, then validate again.`,
  };
}

function idsOf(list: readonly unknown[]): string[] {
  const ids: string[] = [];
  for (const entry of list) {
    const id = (entry as { id?: unknown } | null)?.id;
    if (typeof id === "string") ids.push(id);
  }
  return ids;
}

const quoted = (ids: readonly string[]) => ids.map((id) => `“${id}”`).join(", ");

function roleCards(ctx: RuleContext): Issue[] {
  const input = ctx.roleCards;
  if (input === null) return [];
  const data: RoleCards | null = input.data;
  if (data === null) return [brokenFile(input)];

  const issues: Issue[] = [];
  const add = (line: number, message: string) =>
    issues.push({ file: input.file, line, ruleId: "role-cards", message });
  const { text } = input;

  const roleIds = idsOf(ctx.roles);
  const known = new Set(roleIds);
  const registry = new Set(ctx.registry.map((r) => r.id));
  const sourceKnown = (id: string) => registry.has(ctx.aliases.aliases[id] ?? id);
  const senior: ReadonlySet<string> = new Set(SENIOR_ROLE_IDS);

  const cards = new Map<string, RoleCard>();
  for (const card of data.roles) if (!cards.has(card.id)) cards.set(card.id, card);

  // Which cards point at which role, for the "who reports to them" list.
  const reportingTo = new Map<string, string[]>();
  for (const card of data.roles) {
    if ("to" in card.reportsTo) {
      const list = reportingTo.get(card.reportsTo.to) ?? [];
      if (!list.includes(card.id)) list.push(card.id);
      reportingTo.set(card.reportsTo.to, list);
    }
  }

  // Coverage: every role of research/roles.json has exactly one card.
  const counts = new Map<string, number>();
  for (const card of data.roles) counts.set(card.id, (counts.get(card.id) ?? 0) + 1);
  const missing = roleIds.filter((id) => !counts.has(id));
  const repeated = [...counts].filter(([id, n]) => known.has(id) && n > 1).map(([id]) => id);
  if (missing.length > 0 || repeated.length > 0) {
    const parts = [
      ...(missing.length > 0 ? [`no card for ${quoted(missing)}`] : []),
      ...(repeated.length > 0 ? [`${quoted(repeated)} more than once`] : []),
    ];
    add(
      lineIn(text, "roles"),
      `Role cards list ${parts.join(" and ")}; every role in research/roles.json needs exactly one card.`,
    );
  }

  const over = (id: string, line: number, what: string, words: string, limit: number) => {
    const n = countWords(words);
    if (n > limit) add(line, `Role card “${id}”: ${what} has ${n} words; keep it to ${limit}.`);
  };

  for (const card of data.roles) {
    const id = card.id;
    const at = cardLine(text, id);
    const knownRole = known.has(id);
    if (!knownRole) {
      add(
        at,
        `Role card “${id}” is not in research/roles.json. Fix the id or add the role there first.`,
      );
    } else {
      const shouldBeSenior = senior.has(id);
      if (shouldBeSenior !== (card.tier === "senior")) {
        add(
          fieldLine(text, id, "tier"),
          `Role card “${id}” is marked ${card.tier}, but it ${shouldBeSenior ? "is" : "is not"} one of the 8 senior roles. Fix the tier.`,
        );
      }
    }

    if (card.tier === "senior") {
      for (const field of SENIOR_FIELDS) {
        if (card[field] === undefined) {
          add(
            at,
            `Senior role card “${id}” is missing “${field}”. Fill it from a source, or write "Not stated in public job ads".`,
          );
        }
      }
    }

    // Every stated or typical line cites registry ids.
    const lines: [string, { sources: string[] } | { notStated: true }][] = [
      ["purpose", card.purpose],
      ["reportsTo", card.reportsTo],
      ...(card.responsibilities ?? []).map((l): [string, typeof l] => ["responsibilities", l]),
      ...(card.decisions ?? []).map((l): [string, typeof l] => ["decisions", l]),
    ];
    for (const [field, line] of lines) {
      if ("notStated" in line) continue;
      if (line.sources.length === 0 || !line.sources.every(sourceKnown)) {
        add(
          fieldLine(text, id, field),
          `Role card “${id}”, line “${field}”, has no source. Add a registry id.`,
        );
      }
    }

    // A reporting line points at a role card or the board, never at its own card.
    if ("to" in card.reportsTo) {
      const to = card.reportsTo.to;
      if (to === id || (to !== BOARD && !cards.has(to))) {
        add(
          fieldLine(text, id, "reportsTo"),
          `Role card “${id}” reports to “${to}”, which is not another role card or “${BOARD}”. Fix the id.`,
        );
      }
    }

    // The list of who reports to a role agrees with the cards' own reporting lines.
    if (card.reports !== undefined) {
      const derived = reportingTo.get(id) ?? [];
      const reportsLine = fieldLine(text, id, "reports");
      for (const r of card.reports) {
        if (!derived.includes(r)) {
          add(
            reportsLine,
            `Role card “${id}” lists “${r}” under who reports to them, but the card of “${r}” does not report to “${id}”. Fix the list.`,
          );
        }
      }
      for (const r of derived) {
        if (!card.reports.includes(r)) {
          add(
            reportsLine,
            `Role card “${id}” does not list “${r}” under who reports to them, but the card of “${r}” reports to “${id}”. Add it to the list.`,
          );
        }
      }
    }

    if (!("notStated" in card.purpose)) {
      over(
        id,
        fieldLine(text, id, "purpose"),
        "the purpose",
        card.purpose.text,
        ROLE_CARD_LIMITS.purpose,
      );
    }
    for (const line of card.responsibilities ?? []) {
      if ("notStated" in line) continue;
      over(
        id,
        fieldLine(text, id, "responsibilities"),
        "a responsibility",
        line.text,
        ROLE_CARD_LIMITS.responsibility,
      );
    }
  }
  return issues;
}

function roleCardsVerified(ctx: RuleContext): Issue[] {
  const input = ctx.roleCards;
  const data = input?.data;
  if (input == null || data == null || data.status !== "shipped") return [];
  const issues: Issue[] = [];
  const gate = (file: string, line: number, problem: string) =>
    issues.push({
      file,
      line,
      ruleId: "role-cards-verified",
      message: `Role cards are marked shipped but ${problem}. Run the role-cards verifier, then validate again.`,
    });
  const statusLine = lineIn(input.text, "status");

  const found = input.verification;
  if (found === null) {
    gate(input.file, statusLine, "have no verification.json");
    return issues;
  }
  const record = found.record;
  if (record === null) {
    gate(found.file, 1, "their verification.json is not a valid record");
    return issues;
  }
  const at = (needle: string) => lineIn(found.text, needle);

  if (record.file !== FILE) {
    gate(found.file, at("file"), `their verification.json is for “${record.file}”`);
  }
  if (sameActor(record.verifier, data.author) || sameActor(record.verifier, record.author)) {
    gate(found.file, at("verifier"), "were verified by their own author");
  }
  if (record.contentSha256 !== contentFileSha256("role-cards", data)) {
    gate(input.file, statusLine, "changed after they were verified");
  }
  if (!OPUS.test(record.verifierModel)) {
    gate(found.file, at("verifierModel"), "were not verified by Opus");
  }

  for (const t of recordTimeProblems(record)) {
    gate(found.file, t.claimId === null ? at("verifiedAt") : at(t.claimId), t.message);
  }

  const claims = roleCardsClaims(data, roleTitles(ctx.roles));
  const recorded = new Map(record.claims.map((c) => [c.claimId, c]));
  for (const claim of claims) {
    if (recorded.has(claim.claimId)) continue;
    const [roleId, fieldId] = claim.claimId.split("/");
    const field = ROLE_CARD_CLAIM_FIELDS.find((f) => ROLE_CARD_CLAIM_FIELD_IDS[f] === fieldId);
    gate(
      input.file,
      fieldLine(input.text, roleId as string, field ?? "purpose"),
      `have an unverified claim “${claim.claimId}”`,
    );
  }
  const byId = new Map(claims.map((c) => [c.claimId, c]));
  for (const rec of record.claims) {
    const claim = byId.get(rec.claimId);
    if (claim === undefined) {
      gate(found.file, at(rec.claimId), `have a stale claim “${rec.claimId}” in verification.json`);
      continue;
    }
    // How the source was read: not at all, or by a fetch its terms forbid (WR-C-01 follow-up).
    const readProblem = contentReadProblem(rec, ctx);
    if (readProblem !== null) gate(found.file, at(rec.claimId), `have ${readProblem}`);
    if (rec.verdict !== "supported" && !isNotRead(rec)) {
      gate(
        found.file,
        at(rec.claimId),
        `have ${rec.verdict === "unsupported" ? "an unsupported" : "a contested"} claim “${rec.claimId}”`,
      );
    }
    for (const problem of bindingProblems(asLessonClaim(claim), rec, ctx)) {
      gate(found.file, at(rec.claimId), problem);
    }
    if (isNotRead(rec)) continue;
    // The 25-word cap and the quoting licence hold for a record however it was written (WR-C-03).
    for (const message of excerptProblems(rec, ctx)) {
      issues.push({
        file: found.file,
        line: at(rec.claimId),
        ruleId: "role-cards-verified",
        message,
      });
    }
    if (
      rec.excerptId !== undefined &&
      registryExcerptSha(rec.sourceId, rec.excerptId, ctx) !== rec.excerptSha256
    ) {
      gate(
        found.file,
        at(rec.claimId),
        `have an excerpt for “${rec.claimId}” that does not match registry excerpt “${rec.excerptId}”`,
      );
    }
  }
  return issues;
}

const none = (): Issue[] => [];

export const roleCardsRules: readonly RuleEntry[] = [
  { id: "role-cards", run: none, runOnce: roleCards },
  { id: "role-cards-verified", run: none, runOnce: roleCardsVerified },
];

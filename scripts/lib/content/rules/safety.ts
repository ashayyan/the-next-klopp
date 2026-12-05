// Safety rules: lesson MDX is compiled to JavaScript that runs in the learner's browser, so a
// lesson may hold only prose and the provider's components (threat T-05-03), with links that are
// https or inside the app (T-05-04), no stray metadata block, and block and inline components in
// the places they render correctly (05-RESEARCH Pitfall 2). Erasable TypeScript only.

import { CARD_MARK_KINDS } from "../../../../src/content/mdx/cardMarkKinds.ts";
import { isAllowedUrl, printableUrl } from "../../../../src/content/url.ts";
import {
  REPLICA_CALLOUT_MODES,
  REPLICA_FRAMES,
} from "../../../../src/interactions/app-replica/frames.ts";
import { SIZE_STILL_SHOWS } from "../../../../src/interactions/pitch-size/model.ts";
import {
  asNode,
  isJsxElement,
  lineOf,
  type MdAttributeExpression,
  type MdNode,
  stringAttribute,
  walk,
} from "../parse.ts";
import type { Issue, LessonInput, RuleEntry } from "./index.ts";

/** Components that render a block: opening tag on its own line, then a blank line. */
const FLOW_COMPONENTS = [
  "Step",
  "Visual",
  "SizeStill",
  "CardMark",
  "ReplicaFrame",
  "ConnectRow",
  "Rule",
  "Contested",
  "Beat",
] as const;
/** Components that sit inside a sentence. `<Stat variant="figure">` is the one flow use of Stat. */
const TEXT_COMPONENTS = ["Fact", "Stat", "Num", "Term"] as const;
const FLOW = new Set<string>(FLOW_COMPONENTS);
const TEXT = new Set<string>(TEXT_COMPONENTS);
const KNOWN = new Set<string>([...FLOW_COMPONENTS, ...TEXT_COMPONENTS]);

const displayName = (node: MdNode) => node.name ?? "";

function mdxFrontmatter(lesson: LessonInput): Issue[] {
  return (asNode(lesson.tree).children ?? [])
    .filter((n) => n.type === "yaml" || n.type === "toml")
    .map((n) => ({
      file: lesson.mdxPath,
      line: lineOf(n),
      ruleId: "mdx-frontmatter",
      message:
        "lesson.mdx starts with a frontmatter block. Lessons keep all metadata in lesson.json; delete the block.",
    }));
}

interface EsNode {
  type: string;
  [key: string]: unknown;
}

const asEs = (value: unknown): EsNode | null =>
  typeof value === "object" && value !== null && typeof (value as EsNode).type === "string"
    ? (value as EsNode)
    : null;

/** `{ claim: "…", source: "…" }` written with plain keys and string literals only. */
function isSideLiteral(node: EsNode | null): boolean {
  if (node?.type !== "ObjectExpression" || !Array.isArray(node.properties)) return false;
  const keys: string[] = [];
  for (const raw of node.properties) {
    const property = asEs(raw);
    if (
      property?.type !== "Property" ||
      property.kind !== "init" ||
      property.computed === true ||
      property.method === true ||
      property.shorthand === true
    ) {
      return false;
    }
    const key = asEs(property.key);
    const name =
      key?.type === "Identifier"
        ? key.name
        : key?.type === "Literal" && typeof key.value === "string"
          ? key.value
          : null;
    const value = asEs(property.value);
    if (typeof name !== "string" || value?.type !== "Literal" || typeof value.value !== "string") {
      return false;
    }
    keys.push(name);
  }
  return keys.length === 2 && keys.includes("claim") && keys.includes("source");
}

/** `sides={[…]}` is static: an array literal of side objects, nothing computed (Pattern 2). */
export function isStaticSides(expression: MdAttributeExpression): boolean {
  const program = asEs(expression.data?.estree);
  const body = program && Array.isArray(program.body) ? program.body : [];
  if (body.length !== 1) return false;
  const statement = asEs(body[0]);
  const array = statement?.type === "ExpressionStatement" ? asEs(statement.expression) : null;
  if (array?.type !== "ArrayExpression" || !Array.isArray(array.elements)) return false;
  return array.elements.every((element) => isSideLiteral(asEs(element)));
}

function mdxCode(lesson: LessonInput): Issue[] {
  const issues: Issue[] = [];
  const add = (line: number, kind: string) =>
    issues.push({
      file: lesson.mdxPath,
      line,
      ruleId: "mdx-code",
      message: `Line ${line} holds code (${kind}). Lessons may not contain import, export or {…} expressions; use a lesson component instead.`,
    });
  walk(asNode(lesson.tree), (node) => {
    if (node.type === "mdxjsEsm") add(lineOf(node), "import or export");
    else if (node.type === "mdxFlowExpression" || node.type === "mdxTextExpression") {
      add(lineOf(node), "expression");
    } else if (isJsxElement(node)) {
      for (const attribute of node.attributes ?? []) {
        const line = lineOf(attribute, lineOf(node));
        const kind = `attribute expression on <${displayName(node)}>`;
        if (attribute.type === "mdxJsxExpressionAttribute") {
          add(line, kind);
          continue;
        }
        const value = attribute.value;
        if (value === null || value === undefined || typeof value === "string") continue;
        const allowed =
          node.name === "Contested" && attribute.name === "sides" && isStaticSides(value);
        if (!allowed) add(line, kind);
      }
    }
  });
  return issues;
}

function blockComponent(lesson: LessonInput): Issue[] {
  const issues: Issue[] = [];
  walk(asNode(lesson.tree), (node) => {
    const name = node.name;
    if (!isJsxElement(node) || typeof name !== "string") return;
    if (FLOW.has(name) && node.type === "mdxJsxTextElement") {
      issues.push({
        file: lesson.mdxPath,
        line: lineOf(node),
        ruleId: "block-component",
        message: `<${name}> must sit on its own line with a blank line after it. Put the opening tag on a line of its own.`,
      });
    } else if (
      TEXT.has(name) &&
      node.type === "mdxJsxFlowElement" &&
      !(name === "Stat" && stringAttribute(node, "variant") === "figure")
    ) {
      issues.push({
        file: lesson.mdxPath,
        line: lineOf(node),
        ruleId: "block-component",
        message: `<${name}> belongs inside a sentence, not on its own line. Move it into the paragraph.`,
      });
    }
  });
  return issues;
}

function unknownComponent(lesson: LessonInput): Issue[] {
  const issues: Issue[] = [];
  walk(asNode(lesson.tree), (node) => {
    if (!isJsxElement(node)) return;
    if (typeof node.name === "string" && KNOWN.has(node.name)) {
      // `<SizeStill show>` takes one value of a closed list (threat T-07-08, ADR 0016).
      const show = node.name === "SizeStill" ? stringAttribute(node, "show") : undefined;
      if (
        node.name === "SizeStill" &&
        !(SIZE_STILL_SHOWS as readonly string[]).includes(show ?? "")
      ) {
        issues.push({
          file: lesson.mdxPath,
          line: lineOf(node),
          ruleId: "unknown-component",
          message: `<SizeStill show=${show === undefined ? "missing" : `"${show}"`}> is not a size still. Use show="${SIZE_STILL_SHOWS.join('", "')}".`,
        });
      }
      // `<CardMark kind>` takes one value of a closed list (threat T-08.1-19, STYLE.md §4).
      const kind = node.name === "CardMark" ? stringAttribute(node, "kind") : undefined;
      if (
        node.name === "CardMark" &&
        !(CARD_MARK_KINDS as readonly string[]).includes(kind ?? "")
      ) {
        issues.push({
          file: lesson.mdxPath,
          line: lineOf(node),
          ruleId: "unknown-component",
          message: `<CardMark kind=${kind === undefined ? "missing" : `"${kind}"`}> is not a card mark. Use kind="${CARD_MARK_KINDS.join('", "')}".`,
        });
      }
      // `<Visual crop law attacker compare caption compareCaption>` take a numeric range and
      // closed forms (08.1-11, threat T-08.1-19).
      if (node.name === "Visual") {
        const crop = stringAttribute(node, "crop");
        if (crop !== undefined) {
          const match = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(crop.trim());
          const ok =
            match !== null &&
            Number(match[1]) < Number(match[2]) &&
            Number(match[1]) >= 0 &&
            Number(match[2]) <= 105;
          if (!ok) {
            issues.push({
              file: lesson.mdxPath,
              line: lineOf(node),
              ruleId: "unknown-component",
              message: `<Visual crop="${crop}"> is not a crop. Use crop="<from>-<to>" in metres inside 0-105, from smaller than to.`,
            });
          }
        }
        const law = stringAttribute(node, "law");
        if (law !== undefined && law !== "offside") {
          issues.push({
            file: lesson.mdxPath,
            line: lineOf(node),
            ruleId: "unknown-component",
            message: `<Visual law="${law}"> is not a law overlay. Use law="offside".`,
          });
        }
        if (law !== undefined && stringAttribute(node, "attacker") === undefined) {
          issues.push({
            file: lesson.mdxPath,
            line: lineOf(node),
            ruleId: "unknown-component",
            message: `<Visual law="${law}"> needs attacker="<entity id>": the overlay marks the attacker it names.`,
          });
        }
        const compare = stringAttribute(node, "compare");
        if (compare !== undefined) {
          if (!compare.startsWith("authored:")) {
            issues.push({
              file: lesson.mdxPath,
              line: lineOf(node),
              ruleId: "unknown-component",
              message: `<Visual compare="${compare}"> is not a compare still. Compare pairs two authored illustrations; use compare="authored:<id>".`,
            });
          }
          if (
            stringAttribute(node, "caption") === undefined ||
            stringAttribute(node, "compareCaption") === undefined
          ) {
            issues.push({
              file: lesson.mdxPath,
              line: lineOf(node),
              ruleId: "unknown-component",
              message: `<Visual compare="${compare}"> needs caption and compareCaption: each still of the pair is named in words under it.`,
            });
          }
        }
        for (const name of ["caption", "compareCaption"] as const) {
          const value = stringAttribute(node, name);
          if (value !== undefined && value.trim().split(/\s+/).length > 6) {
            issues.push({
              file: lesson.mdxPath,
              line: lineOf(node),
              ruleId: "unknown-component",
              message: `<Visual ${name}="${value}"> is over six words. A still caption names the figure in at most six words.`,
            });
          }
        }
      }
      // `<ReplicaFrame frame callouts>` take values of closed lists (threat T-07-36, D-12).
      if (node.name === "ReplicaFrame") {
        const frame = stringAttribute(node, "frame");
        const callouts = stringAttribute(node, "callouts");
        if (!(REPLICA_FRAMES as readonly string[]).includes(frame ?? "")) {
          issues.push({
            file: lesson.mdxPath,
            line: lineOf(node),
            ruleId: "unknown-component",
            message: `<ReplicaFrame frame=${frame === undefined ? "missing" : `"${frame}"`}> is not a practice copy. Use frame="${REPLICA_FRAMES.join('", "')}".`,
          });
        }
        if (
          callouts !== undefined &&
          !(REPLICA_CALLOUT_MODES as readonly string[]).includes(callouts)
        ) {
          issues.push({
            file: lesson.mdxPath,
            line: lineOf(node),
            ruleId: "unknown-component",
            message: `<ReplicaFrame callouts="${callouts}"> is not a callouts mode. Use callouts="${REPLICA_CALLOUT_MODES.join('", "')}".`,
          });
        }
      }
      return;
    }
    issues.push({
      file: lesson.mdxPath,
      line: lineOf(node),
      ruleId: "unknown-component",
      message: `<${displayName(node)}> is not a lesson component. Use one of Step, Visual, SizeStill, CardMark, ReplicaFrame, ConnectRow, Fact, Stat, Rule, Contested, Num or Term.`,
    });
  });
  return issues;
}

/**
 * `<Beat t label>` belongs directly inside one `<Step>` of a case-study lesson, four at most per
 * step (08.1-14, ADR 0039): anywhere else it cannot reach the step's figure, so the lesson would
 * teach a story without its states. Attributes are a closed list — the MDX compiler passes them
 * as strings, so `t` must be a plain non-negative number and `label` a short Label.
 */
const BEAT_ATTRIBUTES = new Set(["t", "label"]);
const BEAT_LABEL_MAX = 40;
const BEAT_MAX_PER_STEP = 4;

function beatOutsideCaseStudy(lesson: LessonInput): Issue[] {
  const issues: Issue[] = [];
  const perStep = new Map<string, number>();
  walk(asNode(lesson.tree), (node, ancestors) => {
    if (!isJsxElement(node) || node.name !== "Beat") return;
    const stepNode = [...ancestors]
      .reverse()
      .find((a) => a.type === "mdxJsxFlowElement" && a.name === "Step");
    const step = stepNode ? stringAttribute(stepNode, "id") : undefined;
    const where = step !== undefined ? ` in step “${step}”` : "";
    const parent = ancestors[ancestors.length - 1];
    if (!(parent?.type === "mdxJsxFlowElement" && parent.name === "Step")) {
      issues.push({
        file: lesson.mdxPath,
        line: lineOf(node),
        ruleId: "beat-outside-case-study",
        message: `<Beat>${where} is not directly inside a <Step>. It cannot reach the step's figure.`,
      });
      return;
    }
    if (lesson.spec?.template !== "case-study") {
      issues.push({
        file: lesson.mdxPath,
        line: lineOf(node),
        ruleId: "beat-outside-case-study",
        message: `<Beat>${where} is in a “${lesson.spec?.template ?? "unknown"}” lesson. Beats belong to a case study, one figure state each.`,
      });
    }
    for (const attribute of node.attributes ?? []) {
      if (
        attribute.type === "mdxJsxAttribute" &&
        typeof attribute.name === "string" &&
        !BEAT_ATTRIBUTES.has(attribute.name)
      ) {
        issues.push({
          file: lesson.mdxPath,
          line: lineOf(node),
          ruleId: "beat-outside-case-study",
          message: `<Beat ${attribute.name}="${stringAttribute(node, attribute.name) ?? ""}">${where} is not a beat attribute. Use t and label only.`,
        });
      }
    }
    const t = stringAttribute(node, "t");
    if (t === undefined || !/^\d+(?:\.\d+)?$/.test(t.trim())) {
      issues.push({
        file: lesson.mdxPath,
        line: lineOf(node),
        ruleId: "beat-outside-case-study",
        message: `<Beat t=${t === undefined ? "missing" : `"${t}"`}>${where} is not a beat time. Use t="<seconds>", a plain non-negative number.`,
      });
    }
    const label = stringAttribute(node, "label");
    if (label !== undefined && [...label].length > BEAT_LABEL_MAX) {
      issues.push({
        file: lesson.mdxPath,
        line: lineOf(node),
        ruleId: "beat-outside-case-study",
        message: `<Beat label> of ${[...label].length} characters${where} passes 40. Keep the label short.`,
      });
    }
    if (step !== undefined) {
      const count = (perStep.get(step) ?? 0) + 1;
      perStep.set(step, count);
      if (count > BEAT_MAX_PER_STEP) {
        issues.push({
          file: lesson.mdxPath,
          line: lineOf(node),
          ruleId: "beat-outside-case-study",
          message: `Step “${step}” has more than four beats. One figure state each, four at most.`,
        });
      }
    }
  });
  return issues;
}

// `https:` or a root-relative path that stays on the app origin, control characters refused
// (CR-02). One definition, shared with the MDX `a` component that re-checks links at render.
export { isAllowedUrl };

function linkScheme(lesson: LessonInput): Issue[] {
  const issues: Issue[] = [];
  walk(asNode(lesson.tree), (node, ancestors) => {
    const urls: string[] = [];
    if (
      (node.type === "link" || node.type === "image" || node.type === "definition") &&
      typeof node.url === "string"
    ) {
      urls.push(node.url);
    }
    if (isJsxElement(node)) {
      for (const name of ["href", "src", "to"]) {
        const value = stringAttribute(node, name);
        if (value !== undefined) urls.push(value);
      }
    }
    if (urls.length === 0) return;
    const stepNode = [...ancestors]
      .reverse()
      .find((a) => a.type === "mdxJsxFlowElement" && a.name === "Step");
    const step = stepNode ? stringAttribute(stepNode, "id") : undefined;
    for (const url of urls) {
      if (isAllowedUrl(url)) continue;
      const where = step !== undefined ? ` in step “${step}”` : "";
      issues.push({
        file: lesson.mdxPath,
        line: lineOf(node),
        ruleId: "link-scheme",
        message: `Link “${printableUrl(url)}”${where} is not https or a path inside the app. Use an https link or cite the source with a claim component.`,
      });
    }
  });
  return issues;
}

export const safetyRules: readonly RuleEntry[] = [
  { id: "mdx-frontmatter", run: mdxFrontmatter },
  { id: "mdx-code", run: mdxCode },
  { id: "block-component", run: blockComponent },
  { id: "unknown-component", run: unknownComponent },
  { id: "beat-outside-case-study", run: beatOutsideCaseStudy },
  { id: "link-scheme", run: linkScheme },
];

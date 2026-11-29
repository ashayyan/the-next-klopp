// The content file hash (D-25): stable across key order and whitespace, blind to `status`, and
// sensitive to any other edit, so a verifier record goes stale exactly when the content changes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contentFileSha256 } from "./contentHash.ts";

const ROOT = join(import.meta.dirname, "..", "..", "..");
const placement = JSON.parse(readFileSync(join(ROOT, "content/placement/placement.json"), "utf8"));

describe("contentFileSha256", () => {
  it("is a 64-character hex digest", () => {
    expect(contentFileSha256("placement", placement)).toMatch(/^[a-f0-9]{64}$/);
  });

  it("is stable across key order and whitespace", () => {
    const reordered = JSON.parse(
      JSON.stringify({ pfsa: placement.pfsa, parts: placement.parts, ...placement }, null, 4),
    );
    const reversed = Object.fromEntries(Object.entries(placement).reverse());
    expect(contentFileSha256("placement", reordered)).toBe(
      contentFileSha256("placement", placement),
    );
    expect(contentFileSha256("placement", reversed)).toBe(
      contentFileSha256("placement", placement),
    );
  });

  it("ignores status, so shipping a verified file keeps the record valid", () => {
    const shipped = { ...placement, status: "shipped" };
    expect(contentFileSha256("placement", shipped)).toBe(contentFileSha256("placement", placement));
  });

  it("changes when one item's answer changes", () => {
    const edited = structuredClone(placement);
    const item = edited.parts[0].items[0];
    item.answer = item.options.find((o: { id: string }) => o.id !== item.answer).id;
    expect(contentFileSha256("placement", edited)).not.toBe(
      contentFileSha256("placement", placement),
    );
  });

  it("changes when the author, a source or a course name changes", () => {
    const base = contentFileSha256("placement", placement);
    for (const edit of [
      (d: typeof placement) => {
        d.author = "someone-else";
      },
      (d: typeof placement) => {
        d.parts[1].items[0].sources = ["src-ifab-offside"];
      },
      (d: typeof placement) => {
        d.pfsa.courses[0].name = "Level 2 Something Else";
      },
    ]) {
      const d = structuredClone(placement);
      edit(d);
      expect(contentFileSha256("placement", d)).not.toBe(base);
    }
  });

  it("separates the kinds", () => {
    expect(contentFileSha256("placement", placement)).not.toBe(
      contentFileSha256("role-cards", placement),
    );
  });
});

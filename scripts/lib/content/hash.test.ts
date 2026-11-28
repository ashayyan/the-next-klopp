// contentSha256 invariants (05-RESEARCH Pattern 7, Pitfall 5): status and shippedAt never stale a
// record; one changed MDX word or step id does; CRLF and LF MDX hash the same.
import { describe, expect, it } from "vitest";
import { canonicalJson, contentSha256 } from "./hash.ts";

const spec = {
  id: "fx-hash",
  version: 1,
  status: "shippable",
  steps: [{ id: "hook-the-goal", stage: "hook", dataRefs: [] }],
  roles: ["head-coach"],
};
const mdx = '<Step id="hook-the-goal">\n\n## A heading\n\nThe ball crosses the line.\n\n</Step>\n';

describe("canonicalJson", () => {
  it("sorts keys at every depth and drops whitespace", () => {
    expect(canonicalJson({ b: 1, a: { d: [3, { z: 1, y: 2 }], c: "x" } })).toBe(
      '{"a":{"c":"x","d":[3,{"y":2,"z":1}]},"b":1}',
    );
  });

  it("keeps array order and skips undefined values like JSON.stringify", () => {
    expect(canonicalJson({ list: [2, 1], gone: undefined })).toBe('{"list":[2,1]}');
  });

  it("gives the same text for the same object written in another key order", () => {
    expect(canonicalJson({ x: 1, y: 2 })).toBe(canonicalJson({ y: 2, x: 1 }));
  });
});

describe("contentSha256", () => {
  const base = contentSha256(spec, mdx);

  it("is 64 hex characters", () => {
    expect(base).toMatch(/^[a-f0-9]{64}$/);
  });

  it("ignores status and shippedAt", () => {
    expect(contentSha256({ ...spec, status: "shipped", shippedAt: "2026-11-28" }, mdx)).toBe(base);
    expect(contentSha256({ ...spec, status: "draft" }, mdx)).toBe(base);
  });

  it("changes when one MDX word changes", () => {
    expect(contentSha256(spec, mdx.replace("crosses", "passes"))).not.toBe(base);
  });

  it("changes when a step id changes", () => {
    const steps = [{ ...spec.steps[0], id: "hook-a-goal" }];
    expect(contentSha256({ ...spec, steps }, mdx)).not.toBe(base);
  });

  it("changes when a role changes", () => {
    expect(contentSha256({ ...spec, roles: [] }, mdx)).not.toBe(base);
  });

  it("hashes CRLF and LF MDX the same", () => {
    expect(contentSha256(spec, mdx.replace(/\n/g, "\r\n"))).toBe(base);
  });

  it("does not depend on the key order of the spec", () => {
    const reordered = {
      roles: spec.roles,
      steps: spec.steps,
      status: spec.status,
      version: 1,
      id: spec.id,
    };
    expect(contentSha256(reordered, mdx)).toBe(base);
  });
});

// Tests for the protection smoke (05-19, PLAT-03): the pure classifier on recorded responses, and the
// CLI with a fake fetch so nothing touches the network.
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { classify, main, type ProbeResponse } from "./smoke-protection.ts";

interface RecordedCase {
  name: string;
  response: ProbeResponse;
  expected: { verdict: string; reason: string };
}

const recorded = JSON.parse(readFileSync("scripts/fixtures/protection-responses.json", "utf8")) as {
  cases: RecordedCase[];
};

describe("classify on recorded responses", () => {
  it.each(recorded.cases.map((c) => [c.name, c] as const))("%s", (_name, c) => {
    expect(classify(c.response)).toEqual(c.expected);
  });
});

type FakeFetch = (url: string, init?: RequestInit) => Promise<Response>;

function reply(status: number, headers: Record<string, string>, body: string): Response {
  return new Response(body === "" ? null : body, { status, headers });
}

async function run(argv: string[], fake: FakeFetch) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await main(argv, {
    fetch: fake,
    log: (l) => out.push(l),
    error: (l) => err.push(l),
  });
  return { code, out, err };
}

/** The headers Vercel Authentication answers with (synthetic id, no real deployment). */
const VERCEL = { server: "Vercel", "x-vercel-id": "fra1::abcde-1234567890123-0123456789ab" };
const VERCEL_LOGIN = '<a href="https://vercel.com/sso-api?url=x">Log in to Vercel</a>';

const PROTECTED_FETCH: FakeFetch = async (url) =>
  url.includes("/data/")
    ? reply(403, { ...VERCEL, "set-cookie": "_vercel_sso_nonce=n1; Path=/" }, "Forbidden")
    : reply(401, VERCEL, VERCEL_LOGIN);

const FINGERPRINT = '<meta name="application-name" content="the-next-klopp" />';
const NOT_PROOF =
  "A dead or unknown URL is not proof of protection; check the URL and run this again.";

describe("smoke:protection CLI", () => {
  const dirs: string[] = [];
  afterEach(() => {
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  it("exits 0 when every URL is protected and prints the lines and the summary", async () => {
    const r = await run(
      ["https://one.example.test/", "https://one.example.test/data/catalog.json"],
      PROTECTED_FETCH,
    );
    expect(r.code).toBe(0);
    expect(r.out).toContain("PROTECTED https://one.example.test/ returned 401.");
    expect(r.out).toContain("PROTECTED https://one.example.test/data/catalog.json returned 403.");
    expect(r.out.at(-1)).toBe("smoke:protection: 2 of 2 URLs protected.");
  });

  it("prints the redirect reason for a Vercel login redirect", async () => {
    const r = await run(["https://one.example.test/"], async () =>
      reply(307, { location: "https://vercel.com/sso-api?x=1" }, ""),
    );
    expect(r.code).toBe(0);
    expect(r.out[0]).toBe(
      "PROTECTED https://one.example.test/ returned 307 (redirect to Vercel login).",
    );
  });

  it("exits 1 on a PUBLIC url with the fix instruction", async () => {
    const r = await run(["https://one.example.test/"], async () =>
      reply(200, { "content-type": "text/html" }, `<html>${FINGERPRINT}</html>`),
    );
    expect(r.code).toBe(1);
    expect(r.out[0]).toBe(
      "PUBLIC https://one.example.test/ returned 200 with the app page. Deployment Protection is not covering this URL. Set it to All Deployments with Vercel Authentication, then run this again.",
    );
    expect(r.out.at(-1)).toBe("smoke:protection: 0 of 1 URLs protected.");
  });

  it("exits 1 on a 403 with no Vercel Authentication evidence (WR-07)", async () => {
    const r = await run(["https://one.example.test/"], async () => reply(403, {}, "Forbidden"));
    expect(r.code).toBe(1);
    expect(r.out[0]).toBe(`NOT PROVEN https://one.example.test/ returned 403. ${NOT_PROOF}`);
  });

  it("exits 1 on a dead url and says it is not proof", async () => {
    const r = await run(["https://one.example.test/"], async () => {
      throw new Error("fetch failed");
    });
    expect(r.code).toBe(1);
    expect(r.out[0]).toBe(
      `NOT PROVEN https://one.example.test/ returned fetch failed. ${NOT_PROOF}`,
    );
  });

  it("exits 1 when only some URLs are protected", async () => {
    const r = await run(["https://a.example.test/", "https://b.example.test/"], async (url) =>
      url.includes("//a.")
        ? reply(401, VERCEL, VERCEL_LOGIN)
        : reply(404, { "x-vercel-error": "DEPLOYMENT_NOT_FOUND" }, "gone"),
    );
    expect(r.code).toBe(1);
    expect(r.out).toContain(`NOT PROVEN https://b.example.test/ returned 404. ${NOT_PROOF}`);
    expect(r.out.at(-1)).toBe("smoke:protection: 1 of 2 URLs protected.");
  });

  it("sends a plain unauthenticated GET that does not follow redirects", async () => {
    const seen: { url: string; init: RequestInit | undefined }[] = [];
    await run(["https://one.example.test/learn/x"], async (url, init) => {
      seen.push({ url, init });
      return reply(401, VERCEL, VERCEL_LOGIN);
    });
    expect(seen).toHaveLength(1);
    const init = seen[0]?.init;
    expect(init?.redirect).toBe("manual");
    expect(init?.method ?? "GET").toBe("GET");
    const headerNames = Object.keys((init?.headers as Record<string, string>) ?? {}).map((h) =>
      h.toLowerCase(),
    );
    expect(headerNames).not.toContain("cookie");
    expect(headerNames).not.toContain("authorization");
    expect(headerNames.some((h) => h.includes("bypass"))).toBe(false);
  });

  it("--redact hides every hostname", async () => {
    const r = await run(["--redact", "https://secret-team.example.test/learn/x"], PROTECTED_FETCH);
    expect(r.code).toBe(0);
    const text = r.out.join("\n");
    expect(text).not.toContain("secret-team");
    expect(text).toContain("https://<deployment>/learn/x");
  });

  it("--redact drops the query string, so no token reaches the output (IN-02)", async () => {
    const r = await run(
      [
        "--redact",
        "https://one.example.test/learn/x?x-vercel-protection-bypass=s3cr3t&_vercel_share=t0k",
      ],
      PROTECTED_FETCH,
    );
    const text = r.out.join("\n");
    expect(text).not.toContain("s3cr3t");
    expect(text).not.toContain("t0k");
    expect(text).toContain("https://<deployment>/learn/x?<redacted>");
  });

  it("--out writes JSON results under test-results/ and refuses other places", async () => {
    const target = join("test-results", `smoke-protection-test-${process.pid}.json`);
    try {
      const ok = await run(["--out", target, "https://one.example.test/"], PROTECTED_FETCH);
      expect(ok.code).toBe(0);
      const saved = JSON.parse(readFileSync(target, "utf8")) as {
        results: { verdict: string }[];
      };
      expect(saved.results.map((x) => x.verdict)).toEqual(["PROTECTED"]);
    } finally {
      rmSync(target, { force: true });
    }
    const tmp = mkdtempSync(join(tmpdir(), "klopp-smoke-"));
    dirs.push(tmp);
    const outside = join(tmp, "x.json");
    const bad = await run(["--out", outside, "https://one.example.test/"], PROTECTED_FETCH);
    expect(bad.code).toBe(2);
    expect(existsSync(outside)).toBe(false);
  });

  it("exits 2 with usage when no URL or a bad URL or flag is given", async () => {
    expect((await run([], PROTECTED_FETCH)).code).toBe(2);
    expect((await run(["not a url"], PROTECTED_FETCH)).code).toBe(2);
    expect((await run(["ftp://one.example.test/"], PROTECTED_FETCH)).code).toBe(2);
    expect((await run(["--nope", "https://one.example.test/"], PROTECTED_FETCH)).code).toBe(2);
  });

  it("never shells out to another program", () => {
    const source = readFileSync("scripts/smoke-protection.ts", "utf8");
    expect(source).not.toMatch(/child_process|spawn|execSync|execFile/);
  });
});

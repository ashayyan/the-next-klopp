// Contract tests for the Vercel deploy configuration kept in git (05-19, PLAT-03, PLAT-04).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

interface VercelConfig {
  framework?: string;
  buildCommand?: string;
  outputDirectory?: string;
  rewrites?: { source: string; destination: string }[];
  headers?: { source: string; headers: { key: string; value: string }[] }[];
  github?: { silent?: boolean };
  [key: string]: unknown;
}

const config = JSON.parse(readFileSync("vercel.json", "utf8")) as VercelConfig;

function lines(path: string): string[] {
  return readFileSync(path, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l !== "" && !l.startsWith("#"));
}

describe("vercel.json", () => {
  it("builds with the gated command into dist as a Vite app", () => {
    expect(config.framework).toBe("vite");
    expect(config.buildCommand).toBe("npm run build:vercel");
    expect(config.outputDirectory).toBe("dist");
  });

  it("has one SPA rewrite that leaves assets, data, fonts, icons and the manifest to real files", () => {
    expect(config.rewrites).toHaveLength(1);
    const rewrite = config.rewrites?.[0];
    expect(rewrite?.destination).toBe("/index.html");
    const source = new RegExp(`^${rewrite?.source}$`);
    expect(source.test("/learn/some-lesson")).toBe(true);
    expect(source.test("/")).toBe(true);
    for (const path of [
      "/assets/x.js",
      "/data/catalog.json",
      "/fonts/mona-sans/a.woff2",
      "/icons/icon-192.png",
      "/manifest.webmanifest",
    ]) {
      expect(source.test(path), path).toBe(false);
    }
  });

  it("sets nosniff and a strict referrer policy on every path", () => {
    const all = config.headers?.find((h) => h.source === "/(.*)")?.headers ?? [];
    expect(all).toContainEqual({ key: "X-Content-Type-Options", value: "nosniff" });
    expect(all).toContainEqual({
      key: "Referrer-Policy",
      value: "strict-origin-when-cross-origin",
    });
  });

  it("silences the Vercel bot on the public repo", () => {
    expect(config.github?.silent).toBe(true);
  });

  it("carries no password or bypass setting", () => {
    const text = JSON.stringify(config).toLowerCase();
    expect(text).not.toContain("password");
    expect(text).not.toContain("bypass");
  });
});

describe("Content-Security-Policy (IN-01)", () => {
  const all = config.headers?.find((h) => h.source === "/(.*)")?.headers ?? [];
  const csp = all.find((h) => h.key === "Content-Security-Policy")?.value ?? "";
  const directives = new Map(
    csp
      .split(";")
      .map((d) => d.trim().split(/\s+/))
      .filter((parts) => parts[0] !== "")
      .map((parts) => [parts[0] as string, parts.slice(1)]),
  );

  it("is the exact policy string on every path", () => {
    expect(csp).toBe(
      "default-src 'self'; script-src 'self' 'wasm-unsafe-eval' 'sha256-sRjtsprpUO9IXDBQm3ptfWqvtyCf43jwtBf589LPrkg='; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' http://127.0.0.1:47600 http://localhost:47600; media-src 'self' blob:; worker-src 'self' blob:; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'",
    );
  });

  it("forbids framing, plugins and a foreign base, and allows only the nocookie embed", () => {
    expect(directives.get("frame-ancestors")).toEqual(["'none'"]);
    expect(directives.get("object-src")).toEqual(["'none'"]);
    expect(directives.get("base-uri")).toEqual(["'self'"]);
    expect(directives.get("frame-src")).toEqual(["https://www.youtube-nocookie.com"]);
    expect(directives.get("default-src")).toEqual(["'self'"]);
    expect(directives.get("font-src")).toEqual(["'self'"]);
  });

  it("lets the page reach only itself and Libero on loopback port 47600 (ADR 0030)", () => {
    expect(directives.get("connect-src")).toEqual([
      "'self'",
      "http://127.0.0.1:47600",
      "http://localhost:47600",
    ]);
    for (const [name, values] of directives) {
      if (name === "connect-src") continue;
      expect(values.join(" "), name).not.toContain("47600");
    }
  });

  it("allows no inline or eval script except the hash of index.html's theme script", () => {
    const script = directives.get("script-src") ?? [];
    expect(script).not.toContain("'unsafe-inline'");
    expect(script).not.toContain("'unsafe-eval'");
    // ADR 0033: WebAssembly compilation only (Libero's voice runtime), not JavaScript eval.
    expect(script[1]).toBe("'wasm-unsafe-eval'");
    const html = readFileSync("index.html", "utf8");
    const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1] ?? "");
    expect(inline).toHaveLength(1);
    const hashes = inline.map(
      (body) => `'sha256-${createHash("sha256").update(body).digest("base64")}'`,
    );
    expect(script).toEqual(["'self'", "'wasm-unsafe-eval'", ...hashes]);
  });

  it("is also sent by vite preview, so the walker runs under it", () => {
    const vite = readFileSync("vite.config.ts", "utf8");
    expect(vite).toContain("headers: deployHeaders()");
    expect(vite).toContain('new URL("./vercel.json", import.meta.url)');
  });
});

describe("deploy/vercel-protection.json", () => {
  it("sets Vercel Authentication on all deployments, nothing else", () => {
    const body: unknown = JSON.parse(readFileSync("deploy/vercel-protection.json", "utf8"));
    expect(body).toEqual({ ssoProtection: { deploymentType: "all" } });
  });
});

describe(".vercelignore", () => {
  const entries = lines(".vercelignore");

  it.each([
    "pipeline/data/raw/",
    "pipeline/.venv/",
    "data/raw/",
    "data/statsbomb/",
    "data/last-row/",
    "data/metrica/",
    "data/skillcorner/",
    "public/data/statsbomb/",
    "public/data/last-row/",
    "public/data/metrica/",
    "public/data/skillcorner/",
    ".env",
    ".env.*",
    "!.env.example",
    "feedback/",
    "!scripts/lib/feedback/",
    "the-next-klopp-progress-*.json",
    "test-results/",
    "playwright-report/",
    "dist/",
    "dist-walker/",
    "NEW_PROJECT_INPUT.md",
    "THE_NEXT_KLOPP_MASTER_PROMPT*.md",
    "scratch_tmp_review/",
    ".claude/skills/",
    ".agents/",
    ".taste-skill/",
  ])("lists %s", (entry) => {
    expect(entries).toContain(entry);
  });

  it("lists every rule of .gitignore, so nothing git-ignored is uploaded (IN-05)", () => {
    const ignored = lines(".gitignore");
    expect(ignored.length).toBeGreaterThan(0);
    for (const entry of ignored) expect(entries, entry).toContain(entry);
  });

  it("lists data/ and public/data/ for every local-only dataset of the deny manifest", () => {
    const deny = JSON.parse(readFileSync("deploy/deny-manifest.json", "utf8")) as {
      localOnlyDatasets: string[];
    };
    expect(deny.localOnlyDatasets.length).toBeGreaterThan(0);
    for (const dataset of deny.localOnlyDatasets) {
      expect(entries).toContain(`data/${dataset}/`);
      expect(entries).toContain(`public/data/${dataset}/`);
    }
  });

  it("covers every local-only data line of .gitignore", () => {
    const local = lines(".gitignore").filter(
      (l) => /(^|\/)data\//.test(l) && !l.startsWith("!") && !l.includes("*"),
    );
    expect(local.length).toBeGreaterThan(0);
    for (const entry of local) expect(entries, entry).toContain(entry);
  });
});

describe("index.html fingerprint", () => {
  it("holds the application-name meta exactly once", () => {
    const html = readFileSync("index.html", "utf8");
    const hits = html.match(/<meta name="application-name" content="the-next-klopp"\s*\/>/g);
    expect(hits).toHaveLength(1);
    expect(html.match(/name="application-name"/g)).toHaveLength(1);
  });
});

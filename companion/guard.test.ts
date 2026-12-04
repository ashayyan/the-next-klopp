// Unit tests of the companion guard and configuration (ADR 0030, T-17-01..T-17-05).
import { describe, expect, it } from "vitest";
import {
  configFromEnv,
  DEFAULT_ORIGINS,
  normaliseOllamaHost,
  normaliseOrigin,
  parseOrigins,
} from "./config.ts";
import {
  bearerToken,
  credentialInQuery,
  hostAllowed,
  originAllowed,
  RateLimiter,
  tokensEqual,
} from "./guard.ts";

describe("hostAllowed (DNS rebinding)", () => {
  it("accepts only the two loopback names on the bound port", () => {
    expect(hostAllowed("127.0.0.1:47600", 47600)).toBe(true);
    expect(hostAllowed("localhost:47600", 47600)).toBe(true);
    expect(hostAllowed("LOCALHOST:47600", 47600)).toBe(true);
  });

  it.each([
    undefined,
    "",
    "127.0.0.1",
    "127.0.0.1:47601",
    "evil.example:47600",
    "attacker.rebind.example",
    "0.0.0.0:47600",
    "[::1]:47600",
    "localhost.evil.example:47600",
  ])("refuses %s", (host) => {
    expect(hostAllowed(host, 47600)).toBe(false);
  });
});

describe("originAllowed", () => {
  const allowed = new Set(DEFAULT_ORIGINS);
  it("accepts the study, dev and walker origins", () => {
    for (const origin of [
      "http://localhost:5173",
      "http://127.0.0.1:4173",
      "http://localhost:4174",
      "http://localhost:4176",
    ]) {
      expect(originAllowed(origin, allowed), origin).toBe(true);
    }
  });

  it.each([
    undefined,
    "null",
    "*",
    "https://evil.example",
    "http://localhost:5174",
    "http://localhost:5173/",
    "https://localhost:5173",
  ])("refuses %s", (origin) => {
    expect(originAllowed(origin, allowed)).toBe(false);
  });

  it("has no wildcard and no port outside 4173-4176 and 5173 by default", () => {
    expect(DEFAULT_ORIGINS).not.toContain("*");
    for (const origin of DEFAULT_ORIGINS) {
      expect(origin).toMatch(/^http:\/\/(localhost|127\.0\.0\.1):(5173|4173|4174|4175|4176)$/);
    }
  });
});

describe("BUDDY_ORIGINS parsing", () => {
  it("normalises a plain origin and refuses wildcards, paths and credentials", () => {
    expect(normaliseOrigin("https://the-next-klopp.vercel.app")).toBe(
      "https://the-next-klopp.vercel.app",
    );
    expect(normaliseOrigin("https://the-next-klopp.vercel.app/")).toBe(
      "https://the-next-klopp.vercel.app",
    );
    for (const bad of [
      "*",
      "null",
      "",
      "https://x.example/path",
      "ftp://x.example",
      "https://u:p@x.example",
      "https://*.vercel.app",
    ]) {
      expect(normaliseOrigin(bad), bad).toBeNull();
    }
  });

  it("splits a comma list and reports the refused entries", () => {
    expect(parseOrigins(" https://a.example , *, https://b.example/x ")).toEqual({
      ok: ["https://a.example"],
      refused: ["*", "https://b.example/x"],
    });
  });

  it("adds BUDDY_ORIGINS to the defaults and keeps the fixed port and model default", () => {
    const { config } = configFromEnv({ BUDDY_ORIGINS: "https://a.example", BUDDY_HOME: "X:/home" });
    expect(config.port).toBe(47600);
    expect(config.model).toBe("gemma4:12b");
    expect(config.ollamaHost).toBe("http://127.0.0.1:11434");
    expect(config.home).toBe("X:/home");
    expect(config.origins).toContain("https://a.example");
    expect(config.origins).toContain("http://localhost:5173");
  });

  it("accepts OLLAMA_HOST as host:port or a URL", () => {
    expect(normaliseOllamaHost("127.0.0.1:11500")).toBe("http://127.0.0.1:11500");
    expect(normaliseOllamaHost("http://box:11434/")).toBe("http://box:11434");
    expect(normaliseOllamaHost(undefined)).toBe("http://127.0.0.1:11434");
  });

  it("reads OLLAMA_HOST the way Ollama does: a bare host gets 11434, bind-all means loopback (WR-06)", () => {
    expect(normaliseOllamaHost("0.0.0.0")).toBe("http://127.0.0.1:11434");
    expect(normaliseOllamaHost("0.0.0.0:11434")).toBe("http://127.0.0.1:11434");
    expect(normaliseOllamaHost("[::]:11434")).toBe("http://127.0.0.1:11434");
    expect(normaliseOllamaHost("box")).toBe("http://box:11434");
    expect(normaliseOllamaHost("http://box")).toBe("http://box");
    expect(normaliseOllamaHost("https://box/ollama/")).toBe("https://box/ollama");
  });
});

describe("bearer token", () => {
  const token = "A".repeat(43);
  it("parses only `Bearer <token>`", () => {
    expect(bearerToken(`Bearer ${token}`)).toBe(token);
    expect(bearerToken(undefined)).toBeNull();
    expect(bearerToken(token)).toBeNull();
    expect(bearerToken(`Basic ${token}`)).toBeNull();
    expect(bearerToken("Bearer a b")).toBeNull();
  });

  it("compares in constant time over digests, any length", () => {
    expect(tokensEqual(token, token)).toBe(true);
    expect(tokensEqual(`${token}x`, token)).toBe(false);
    expect(tokensEqual("", token)).toBe(false);
    expect(tokensEqual("B".repeat(43), token)).toBe(false);
  });

  it("spots a credential in the query string", () => {
    expect(credentialInQuery(new URLSearchParams("token=abc"))).toBe(true);
    expect(credentialInQuery(new URLSearchParams("access_token=abc"))).toBe(true);
    expect(credentialInQuery(new URLSearchParams("apiKey=abc"))).toBe(true);
    expect(credentialInQuery(new URLSearchParams("q=hello"))).toBe(false);
  });
});

describe("RateLimiter", () => {
  it("allows a burst up to capacity, then refills over time, per key", () => {
    let t = 0;
    const limiter = new RateLimiter(3, 1, () => t);
    expect([limiter.take("a"), limiter.take("a"), limiter.take("a")]).toEqual([true, true, true]);
    expect(limiter.take("a")).toBe(false);
    expect(limiter.take("b")).toBe(true);
    t = 1000;
    expect(limiter.take("a")).toBe(true);
    expect(limiter.take("a")).toBe(false);
  });
});

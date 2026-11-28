// The lesson link rule (CR-02): https or an in-app path; control characters and off-origin paths
// are refused, the way the browser would resolve them.
import { describe, expect, it } from "vitest";
import { isAllowedUrl, isAppPath } from "./url.ts";

describe("isAllowedUrl", () => {
  it("accepts https links and in-app paths", () => {
    for (const url of [
      "https://www.theifab.com/laws",
      "HTTPS://example.org",
      "/learn/fx-a-goal-in-ten-actions",
      "/data/catalog.json",
      "/",
      " /tracks ",
    ]) {
      expect(isAllowedUrl(url), url).toBe(true);
    }
  });

  it("refuses other schemes, protocol-relative and backslash paths", () => {
    for (const url of [
      "javascript:alert(1)",
      "http://example.org",
      "data:image/png;base64,AAAA",
      "//evil.example",
      "/\\evil.example",
      "learn/relative",
      "#anchor",
      "",
    ]) {
      expect(isAllowedUrl(url), url).toBe(false);
    }
  });

  it("refuses a tab, newline or carriage return the browser would strip", () => {
    for (const url of ["/\t/evil.example", "/\n/evil.example", "/\r/evil.example", "/\u0000/x"]) {
      // The browser resolves these off the app origin: prove the attack, then the refusal.
      expect(isAllowedUrl(url), JSON.stringify(url)).toBe(false);
    }
    expect(new URL("/\t/evil.example/x", "https://app.example").origin).toBe(
      "https://evil.example",
    );
    expect(isAllowedUrl("https://exa\tmple.org")).toBe(false);
    expect(isAllowedUrl("/learn/a b")).toBe(false);
  });
});

describe("isAppPath", () => {
  it("is true only for an allowed root-relative path", () => {
    expect(isAppPath("/learn/x")).toBe(true);
    expect(isAppPath("https://example.org/x")).toBe(false);
    expect(isAppPath("//example.org")).toBe(false);
  });
});

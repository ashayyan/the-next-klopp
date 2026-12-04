// PH-04: the web app manifest and its self-hosted icons. The committed files must match what
// scripts/design/build-icons.ts makes from the Section token set, every manifest icon must exist with
// the size it claims, and nothing points off the origin.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { faviconSvg, ICONS, manifestJson, markSvg, palette } from "./build-icons.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");
const tokens = palette(read("src/routes/dev-directions/tokens/section.tokens.json"));

/** Width and height from a PNG's IHDR chunk. */
function pngSize(path: string): { width: number; height: number } {
  const bytes = readFileSync(join(ROOT, path));
  expect(bytes.subarray(1, 4).toString("ascii"), `${path} is a PNG`).toBe("PNG");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

describe("web app manifest (PH-04)", () => {
  const manifest = JSON.parse(read("public/manifest.webmanifest")) as {
    name: string;
    short_name: string;
    start_url: string;
    scope: string;
    display: string;
    icons: { src: string; sizes: string; purpose: string }[];
  };

  it("is the generated file, so a token change is one `npm run icons` away", () => {
    expect(read("public/manifest.webmanifest")).toBe(manifestJson(tokens));
    expect(read("public/icons/mark.svg")).toBe(markSvg(tokens));
    expect(read("public/icons/mark-maskable.svg")).toBe(markSvg(tokens, 0.72));
    expect(read("public/icons/favicon.svg")).toBe(faviconSvg(tokens));
  });

  it("installs standalone at the root with the brand's names (BRAND.md §1)", () => {
    expect(manifest.name).toBe("The Next Klopp");
    expect(manifest.short_name).toBe("Next Klopp");
    expect(manifest.start_url).toBe("/");
    expect(manifest.scope).toBe("/");
    expect(manifest.display).toBe("standalone");
  });

  it("lists a 192, a 512 and a maskable icon, each a same-origin PNG of the size it claims", () => {
    expect(manifest.icons.map((i) => `${i.sizes} ${i.purpose}`)).toEqual([
      "192x192 any",
      "512x512 any",
      "512x512 maskable",
    ]);
    for (const icon of manifest.icons) {
      expect(icon.src.startsWith("/icons/"), icon.src).toBe(true);
      const [w, h] = icon.sizes.split("x").map(Number);
      expect(pngSize(`public${icon.src}`)).toEqual({ width: w, height: h });
    }
    const apple = ICONS.find((i) => i.file === "apple-touch-icon.png");
    expect(apple && pngSize(`public/icons/${apple.file}`)).toEqual({ width: 180, height: 180 });
  });

  it("is linked from index.html with credentials, beside the icons, and no service worker", () => {
    const html = read("index.html");
    expect(html).toContain(
      '<link rel="manifest" href="/manifest.webmanifest" crossorigin="use-credentials" />',
    );
    expect(html).toContain('<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />');
    expect(html).toContain("viewport-fit=cover");
    expect(html).not.toMatch(/serviceWorker/);
  });
});

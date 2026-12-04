// App icons and the web app manifest (PH-04; BRAND.md §4 "Mark", DESIGN.md §3.5).
//   node scripts/design/build-icons.ts           write public/icons/* and public/manifest.webmanifest
//   node scripts/design/build-icons.ts --check   exit 1 when the SVGs or the manifest drifted
//
// The mark is the club building in 2:1 isometric, one floor tall: a chalk outline box with one
// square window filled orange, on the night page. The favicon drops the isometric sides and keeps a
// chalk square with an orange window. Colours come from the Section token set
// (src/routes/dev-directions/tokens/section.tokens.json, the brand's set; DESIGN.md §3.7b), dark
// theme: no colour is written in this file. PNGs are rendered from the SVGs with the local Chrome
// (Playwright), so the files are self-hosted and nothing is fetched. Paths come from node:path; the
// repo path holds spaces, so no shell string is built anywhere.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const TOKENS = join(ROOT, "src/routes/dev-directions/tokens/section.tokens.json");
const OUT_DIR = join(ROOT, "public/icons");
const MANIFEST = join(ROOT, "public/manifest.webmanifest");

interface Palette {
  page: string;
  chalk: string;
  orange: string;
}

/** Night page, chalk and the signal orange from the Section token set (dark theme). */
export function palette(tokensJson: string): Palette {
  const doc = JSON.parse(tokensJson) as {
    color: { dark: Record<string, { $value: string }> };
  };
  const pick = (key: string): string => {
    const value = doc.color.dark[key]?.$value;
    if (typeof value !== "string" || !/^#[0-9A-F]{6}$/i.test(value)) {
      throw new Error(`section.tokens.json: color.dark.${key} is not a hex colour`);
    }
    return value;
  };
  return { page: pick("surface-page"), chalk: pick("ink"), orange: pick("accent") };
}

/**
 * The mark on a 512 square. `inset` scales the drawing about the centre: 1 for the "any" icon,
 * smaller for the maskable icon so the building stays inside the 80 % safe circle.
 */
export function markSvg(p: Palette, inset = 1): string {
  // One floor of the building: top rhombus 300 wide (2:1), walls 110 tall, centred on 256.
  const t = `translate(256 256) scale(${inset}) translate(-256 -256)`;
  const box =
    "M256 126 L406 201 L256 276 L106 201 Z M106 201 V311 L256 386 L406 311 V201 M256 276 V386";
  const window = "M156 251 L206 276 V326 L156 301 Z";
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">',
    "<title>The Next Klopp</title>",
    `<rect width="512" height="512" fill="${p.page}"/>`,
    `<g transform="${t}">`,
    `<path d="${window}" fill="${p.orange}"/>`,
    `<path d="${box}" fill="none" stroke="${p.chalk}" stroke-width="14" stroke-linejoin="round" stroke-linecap="round"/>`,
    "</g>",
    "</svg>",
    "",
  ].join("\n");
}

/** The 16 px favicon: a chalk square with an orange window, the isometric sides dropped. */
export function faviconSvg(p: Palette): string {
  return [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="16" height="16">',
    "<title>The Next Klopp</title>",
    `<rect width="16" height="16" rx="2" fill="${p.page}"/>`,
    `<rect x="2.5" y="2.5" width="11" height="11" fill="none" stroke="${p.chalk}" stroke-width="1.5"/>`,
    `<rect x="6" y="6" width="4" height="4" fill="${p.orange}"/>`,
    "</svg>",
    "",
  ].join("\n");
}

export const ICONS = [
  { file: "icon-192.png", size: 192, svg: "mark.svg", purpose: "any" },
  { file: "icon-512.png", size: 512, svg: "mark.svg", purpose: "any" },
  { file: "icon-maskable-512.png", size: 512, svg: "mark-maskable.svg", purpose: "maskable" },
  { file: "apple-touch-icon.png", size: 180, svg: "mark.svg", purpose: null },
] as const;

export function manifestJson(p: Palette): string {
  const manifest = {
    id: "/",
    name: "The Next Klopp",
    short_name: "Next Klopp",
    description: "Football from A to Z, one short visual lesson at a time.",
    lang: "en",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: p.page,
    theme_color: p.page,
    icons: ICONS.filter((i) => i.purpose !== null).map((i) => ({
      src: `/icons/${i.file}`,
      sizes: `${i.size}x${i.size}`,
      type: "image/png",
      purpose: i.purpose,
    })),
  };
  return `${JSON.stringify(manifest, null, 2)}\n`;
}

function textOutputs(p: Palette): { path: string; text: string }[] {
  return [
    { path: join(OUT_DIR, "mark.svg"), text: markSvg(p) },
    { path: join(OUT_DIR, "mark-maskable.svg"), text: markSvg(p, 0.72) },
    { path: join(OUT_DIR, "favicon.svg"), text: faviconSvg(p) },
    { path: MANIFEST, text: manifestJson(p) },
  ];
}

async function renderPngs(): Promise<void> {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch(process.env.CI ? {} : { channel: "chrome" });
  try {
    for (const icon of ICONS) {
      const page = await browser.newPage({
        viewport: { width: icon.size, height: icon.size },
        deviceScaleFactor: 1,
      });
      const svg = readFileSync(join(OUT_DIR, icon.svg), "utf8").replace(
        'width="512" height="512"',
        `width="${icon.size}" height="${icon.size}"`,
      );
      await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`);
      await page.screenshot({
        path: join(OUT_DIR, icon.file),
        clip: { x: 0, y: 0, width: icon.size, height: icon.size },
      });
      await page.close();
    }
  } finally {
    await browser.close();
  }
}

async function main(argv: string[]): Promise<number> {
  const check = argv.includes("--check");
  const p = palette(readFileSync(TOKENS, "utf8"));
  const outputs = textOutputs(p);
  if (check) {
    const drifted = outputs.filter((o) => {
      try {
        return readFileSync(o.path, "utf8") !== o.text;
      } catch {
        return true;
      }
    });
    for (const o of drifted) console.error(`icons: ${o.path} is out of date; run npm run icons`);
    return drifted.length > 0 ? 1 : 0;
  }
  mkdirSync(OUT_DIR, { recursive: true });
  for (const o of outputs) writeFileSync(o.path, o.text);
  await renderPngs();
  console.log(`icons: wrote ${outputs.length} text files and ${ICONS.length} PNGs`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}

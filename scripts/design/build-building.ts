// Building module CLI (Phase 12, UI-01 and UI-02).
//   node scripts/design/build-building.ts           write src/routes/home/building.generated.ts
//   node scripts/design/build-building.ts --check   exit 1 when the module is out of date
// Reads docs/coverage/atoms.json with node:fs; paths resolve from the repo root with node:path
// (the repo path holds spaces). Erasable TypeScript only.
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { type AtomLike, buildFloors, renderModule } from "./building.ts";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
export const ATOMS = resolve(ROOT, "docs", "coverage", "atoms.json");
export const OUT = resolve(ROOT, "src", "routes", "home", "building.generated.ts");

export function expectedModule(): string {
  const doc = JSON.parse(readFileSync(ATOMS, "utf8")) as { atoms: AtomLike[] };
  return renderModule(buildFloors(doc.atoms));
}

function main(argv: readonly string[]): number {
  const text = expectedModule();
  if (argv.includes("--check")) {
    let current = "";
    try {
      current = readFileSync(OUT, "utf8");
    } catch {
      // A missing module is drift too.
    }
    if (current.replace(/\r\n/g, "\n") !== text) {
      console.error("building.generated.ts is out of date: run npm run building");
      return 1;
    }
    console.log("building.generated.ts is up to date");
    return 0;
  }
  writeFileSync(OUT, text);
  console.log(`wrote ${OUT}`);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}

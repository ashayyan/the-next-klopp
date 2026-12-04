// `npm run buddy:voices`: download Libero's voice files once (BUD-04, ADR 0033). Kokoro-82M (fp32 326 MB
// for WebGPU, q8 92 MB for WASM), its tokenizer, two voices and the en-us pronouncing dictionary go
// into <BUDDY_HOME>/voices/, each
// checked against its pinned hash; files already there and correct are kept, so it is safe to rerun.
// The folder's .gitignore names voices/, so the weights never enter its history. Needs the internet
// once (huggingface.co and registry.npmjs.org); after that voice works offline.
//   node companion/voice/main.ts [--small]
// --small skips the fp32 model: speech then runs on the q8 model only (slower, about real time).
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { configFromEnv } from "../config.ts";
import { HomeError, initHome } from "../home.ts";
import { ensureVoices } from "./fetch.ts";

const out = (line: string) => process.stdout.write(`${line}\n`);

async function main(): Promise<number> {
  const { config } = configFromEnv();
  const appRoot = fileURLToPath(new URL("../..", import.meta.url));
  let dir: string;
  try {
    dir = join(initHome(config.home, { appRoot }).dir, "voices");
  } catch (error) {
    if (error instanceof HomeError) {
      out(`buddy:voices: refused the data folder: ${error.message}.`);
      return 1;
    }
    throw error;
  }
  out(`buddy:voices: voice files in ${dir}`);
  const fetched = await ensureVoices(dir, {
    log: (line) => out(`  ${line}`),
    withOptional: !process.argv.includes("--small"),
  });

  out(
    fetched.length === 0
      ? "buddy:voices: everything was already here and checked."
      : `buddy:voices: downloaded and checked ${fetched.length} file(s). Restart npm run buddy if it is running.`,
  );
  return 0;
}

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    out(`buddy:voices: failed: ${error instanceof Error ? error.message : String(error)}`);
    out("Nothing half-downloaded is kept. Check the internet connection and run it again.");
    process.exit(1);
  },
);

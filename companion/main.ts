// `npm run buddy`: start Libero, the local study companion (ADR 0030, BUD-01).
//   node companion/main.ts [--show-token]
// Env: BUDDY_MODEL (default gemma4:12b), OLLAMA_HOST (default http://127.0.0.1:11434),
//      BUDDY_ORIGINS (extra allowed origins, comma-separated, e.g. the Vercel URL),
//      BUDDY_HOME (data folder, default %USERPROFILE%\.klopp-companion),
//      BUDDY_EMBED_MODEL (default embeddinggemma:300m; "off" for full-text search only).
// After it listens, Libero builds its lesson index (ADR 0031) into the data folder; until that is
// done (or when the build fails), football questions get a fixed line and every other reply is
// checked by the chat gate before it is shown (WR-02).
// Libero's memory (ADR 0034) lives in the same folder: USER.md, MEMORY.md, SOUL.md and journal/,
// one git commit per change; without git it is read-only.
// The pairing token is printed on the first run only (or with --show-token); it is never logged.
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BUDDY_BIND, configFromEnv } from "./config.ts";
import { createEngine, type Engine } from "./grounding/engine.ts";
import { type CompanionHome, HomeError, initHome } from "./home.ts";
import { createMemory, type Memory } from "./memory/service.ts";
import { modelInstalled } from "./ollama.ts";
import { createCompanionServer, listenLoopback } from "./server.ts";
import { type Catalogue, loadCatalogue } from "./tools/catalogue.ts";

const out = (line: string) => process.stdout.write(`${line}\n`);
const err = (line: string) => process.stderr.write(`${line}\n`);

async function main(argv: string[]): Promise<number> {
  const showToken = argv.includes("--show-token");
  const { config, refusedOrigins } = configFromEnv();
  for (const origin of refusedOrigins) {
    err(`buddy: ignored BUDDY_ORIGINS entry "${origin}" (use scheme://host[:port], no path)`);
  }
  const appRoot = fileURLToPath(new URL("..", import.meta.url));
  let home: CompanionHome;
  try {
    home = initHome(config.home, { appRoot });
  } catch (error) {
    if (error instanceof HomeError) {
      err(`buddy: refused the data folder: ${error.message}.`);
      return 1;
    }
    throw error;
  }

  let memory: Memory | undefined;
  try {
    memory = createMemory({
      home: home.dir,
      ollamaHost: config.ollamaHost,
      model: config.model,
      secrets: [home.token],
      log: (line) => out(`buddy: ${line}`),
    });
  } catch (error) {
    // The chat works without memory; the cause by name only (never a path or a note).
    err(`buddy: memory is off this run (${error instanceof Error ? error.name : typeof error}).`);
  }

  let engine: Engine | null = null;
  let indexState: "building" | "failed" = "building";
  // The app tools (BUD-03) name and open only shipped lessons; without the manifest they stay off.
  let catalogue: Catalogue | null = null;
  try {
    catalogue = loadCatalogue(appRoot);
  } catch {
    err("buddy: could not read content/lesson-manifest.json; the app tools are off.");
  }
  const server = createCompanionServer({
    port: config.port,
    token: home.token,
    origins: config.origins,
    ollamaHost: config.ollamaHost,
    model: config.model,
    log: (line) => out(`buddy: ${line}`),
    engine: () => engine,
    indexState: () => indexState,
    catalogue,
    // Voice files (BUD-04): downloaded by npm run buddy:voices; the runtime wasm from node_modules.
    voiceDirs: {
      voices: join(home.dir, "voices"),
      runtime: join(appRoot, "node_modules", "onnxruntime-web", "dist"),
    },
    ...(memory ? { memory } : {}),
  });

  try {
    await listenLoopback(server, config.port);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "EADDRINUSE") {
      err(
        `buddy: port ${config.port} is taken. Libero may already be running; close it, then run npm run buddy again.`,
      );
    } else {
      err(`buddy: could not listen on ${BUDDY_BIND}:${config.port} (${code ?? "unknown error"}).`);
    }
    return 1;
  }

  out(`Libero is listening on http://${BUDDY_BIND}:${config.port}`);
  out(`  model ${config.model} via ${config.ollamaHost}`);
  out(
    `  data folder ${home.dir}${home.git === "unavailable" ? " (git not found: no history)" : ""}`,
  );
  if (home.created || showToken) {
    out("");
    out("  Pairing code (paste it once into the Libero panel in the app):");
    out(`  ${home.token}`);
    out("");
  } else {
    out(`  Pairing code: in ${home.dir}, file "token" (or run npm run buddy -- --show-token)`);
  }
  const installed = await modelInstalled(config.ollamaHost, config.model);
  if (installed === null) {
    out(
      "  Ollama is not answering yet. Start Ollama; Libero keeps running and will use it once it is up.",
    );
  } else if (!installed) {
    out(`  The model ${config.model} is not pulled yet. Run: ollama pull ${config.model}`);
  }
  out("Press Ctrl+C to stop.");

  const embedModel = process.env.BUDDY_EMBED_MODEL?.trim();
  const building = new AbortController();
  let stopping = false;
  createEngine({
    root: appRoot,
    home: home.dir,
    ollamaHost: config.ollamaHost,
    model: config.model,
    ...(embedModel === "off" ? { embedder: null } : embedModel ? { embedModel } : {}),
    log: (line) => out(`buddy: ${line}`),
    signal: building.signal,
  }).then(
    (built) => {
      if (stopping) {
        built.close();
        return;
      }
      engine = built;
      out("buddy: lesson index ready; football answers now come with citations.");
    },
    (error: unknown) => {
      indexState = "failed";
      if (stopping) return;
      // The cause by name and code only (IN-07): a message could quote lesson or learner text.
      const name = error instanceof Error ? error.name : typeof error;
      const code = (error as { code?: unknown } | null)?.code;
      err(
        `buddy: the lesson index could not be built (${name}${typeof code === "string" ? ` ${code}` : ""}); football questions get a fixed line until a restart.`,
      );
    },
  );

  const stop = () => {
    stopping = true;
    building.abort();
    memory?.close();
    engine?.close();
    engine = null;
    server.close();
    server.closeAllConnections();
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  return 0;
}

main(process.argv.slice(2)).then(
  (code) => {
    if (code !== 0) process.exit(code);
  },
  () => {
    err("buddy: could not start.");
    process.exit(1);
  },
);

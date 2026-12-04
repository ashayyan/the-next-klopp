// Live router check for the app tools (BUD-03): asks every message of companion/eval/tools.json
// through the same tool step as the service, against the local model, with a stub page (a small
// fixed snapshot; every action is declined) and a stub engine. Prints one line per case and the
// routing accuracy. Exit 0 when every case routes as expected, 1 otherwise, 2 when Ollama or the
// model is missing. Not a CI gate; run by hand after a router or prompt change.
//   node companion/eval/tools-run.ts [--model gemma4:12b]
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DEFAULT_MODEL, normaliseOllamaHost } from "../config.ts";
import type { Engine, Outcome } from "../grounding/engine.ts";
import { modelInstalled } from "../ollama.ts";
import { askWithTools } from "../tools/agent.ts";
import { loadCatalogue } from "../tools/catalogue.ts";
import type { ToolArgs, ToolName } from "../tools/defs.ts";

interface Case {
  id: string;
  message: string;
  expect: ToolName | "none";
  lesson?: string;
  then?: ToolName;
}

const out = (line: string) => process.stdout.write(`${line}\n`);

async function main(argv: string[]): Promise<number> {
  const host = normaliseOllamaHost(process.env.OLLAMA_HOST);
  const i = argv.indexOf("--model");
  const model =
    (i === -1 ? undefined : argv[i + 1]) || process.env.BUDDY_MODEL?.trim() || DEFAULT_MODEL;
  const installed = await modelInstalled(host, model);
  if (installed !== true) {
    out(`tools-run: ${model} is not available at ${host}.`);
    return 2;
  }
  const root = fileURLToPath(new URL("../..", import.meta.url));
  const catalogue = loadCatalogue(root);
  const { cases } = JSON.parse(readFileSync(new URL("./tools.json", import.meta.url), "utf8")) as {
    cases: Case[];
  };
  const engine: Engine = {
    status: { chunks: 0, quarantined: [], vectors: "off", rebuilt: false },
    retrieve: async () => ({ ranked: [], query: null }),
    ask: async (): Promise<Outcome> => ({
      kind: "decline",
      text: "(engine)",
      cites: [],
      detail: {
        retrieved: [],
        raw: null,
        rawCites: [],
        reason: null,
        route: null,
        contested: null,
        ms: 0,
      },
    }),
    close: () => undefined,
  };
  const origin = "http://localhost:5173";
  const page = async (name: ToolName): Promise<unknown> =>
    name === "get_progress"
      ? {
          status: "ok",
          data: {
            origin,
            today: "2026-12-04",
            lessons: [
              {
                id: "kick-off-and-dropped-ball",
                done: false,
                stepId: "lock-in-kick-off-taker",
                updatedAt: "2026-12-03T18:00:00.000Z",
              },
            ],
            lastStudyDay: "2026-12-03",
            lastUnit: null,
          },
        }
      : name.startsWith("get_")
        ? { status: "unavailable" }
        : { status: "declined" };

  let passed = 0;
  const times: number[] = [];
  for (const c of cases) {
    const calls: { name: ToolName; args: ToolArgs }[] = [];
    const started = Date.now();
    await askWithTools(
      engine,
      [{ role: "user", content: c.message }],
      AbortSignal.timeout(60_000),
      {
        catalogue,
        host,
        model,
        origin,
        invoke: async (name, args) => {
          calls.push({ name, args });
          return page(name);
        },
      },
    );
    const ms = Date.now() - started;
    times.push(ms);
    const first = calls[0]?.name ?? "none";
    const lessonOf = (a: ToolArgs | undefined) =>
      a && "id" in a ? a.id : a && "lessonId" in a ? a.lessonId : undefined;
    const notes: string[] = [];
    if (first !== c.expect) notes.push(`routed to ${first}`);
    const acting = calls.find((x) => x.name === (c.then ?? c.expect));
    if (c.lesson && lessonOf(acting?.args) !== c.lesson) {
      notes.push(`lesson ${lessonOf(acting?.args) ?? "none"}`);
    }
    if (c.then && !calls.some((x) => x.name === c.then)) notes.push(`no ${c.then}`);
    const ok = notes.length === 0;
    if (ok) passed += 1;
    out(
      `  ${ok ? "pass" : "FAIL"} ${c.id} ${String(ms).padStart(5)} ms  ${calls.map((x) => x.name).join(" > ") || "none"}  ${notes.join("; ")}`,
    );
  }
  const sorted = [...times].sort((a, b) => a - b);
  out(
    `tools-run: ${passed}/${cases.length} routed as expected; median ${sorted[Math.floor(sorted.length / 2)]} ms, model ${model}`,
  );
  return passed === cases.length ? 0 : 1;
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    out(`tools-run: failed: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(2);
  },
);

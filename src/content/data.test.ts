// @vitest-environment node
// loadDataRef with an injected fetch: the real published scene file, a 404, an HTML fallback page,
// a bad JSON Pointer and refs outside the data-ref pattern (threat T-05-31).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { type FetchLike, loadDataRef, resolvePointer } from "./data.ts";

const FILE = "wyscout/v1-809b8aff1fda/scene-wyscout-2499754-sane-goal.json";
const BODY = readFileSync(
  join(import.meta.dirname, "..", "..", "public", "data", ...FILE.split("/")),
  "utf8",
);

function serve(
  status: number,
  body: string,
  type = "application/json",
): { fetch: FetchLike; asked: string[] } {
  const asked: string[] = [];
  return {
    asked,
    fetch: async (input) => {
      asked.push(input);
      return new Response(body, { status, headers: { "content-type": type } });
    },
  };
}

describe("loadDataRef", () => {
  it("fetches the file under /data/ and applies the JSON Pointer after #", async () => {
    const { fetch, asked } = serve(200, BODY);
    expect(await loadDataRef(`${FILE}#/events/9/t`, fetch)).toEqual({
      status: "ready",
      value: 18.37,
    });
    expect(asked).toEqual([`/data/${FILE}`]);
  });

  it("returns the whole document without a pointer", async () => {
    const result = await loadDataRef(FILE, serve(200, BODY).fetch);
    expect(result.status).toBe("ready");
    expect((result as { value: { id: string } }).value.id).toBe("wyscout-2499754-sane-goal");
  });

  it("gives missing for a 404", async () => {
    expect(await loadDataRef(`${FILE}#/events/9/t`, serve(404, "nope").fetch)).toEqual({
      status: "missing",
    });
  });

  it("gives invalid for an HTML body (the SPA fallback page)", async () => {
    const result = await loadDataRef(FILE, serve(200, "<!doctype html>", "text/html").fetch);
    expect(result.status).toBe("invalid");
  });

  it("gives invalid for a pointer that does not resolve", async () => {
    for (const pointer of ["#/events/99/t", "#/nope", "#events", "#/events/x"]) {
      const result = await loadDataRef(`${FILE}${pointer}`, serve(200, BODY).fetch);
      expect(result.status, pointer).toBe("invalid");
    }
  });

  it("gives invalid for JSON that does not parse", async () => {
    expect((await loadDataRef(FILE, serve(200, "{").fetch)).status).toBe("invalid");
  });

  it("never fetches a ref outside the data-ref pattern", async () => {
    for (const ref of [
      "../secrets.json",
      "wyscout/v1-abc/../../x.json",
      "wyscout/latest/x.json",
      "https://example.org/x.json",
      "/etc/passwd",
    ]) {
      const { fetch, asked } = serve(200, BODY);
      expect((await loadDataRef(ref, fetch)).status, ref).toBe("invalid");
      expect(asked, ref).toEqual([]);
    }
  });

  it("gives error when the fetch itself fails", async () => {
    const result = await loadDataRef(FILE, async () => {
      throw new Error("offline");
    });
    expect(result.status).toBe("error");
  });
});

describe("resolvePointer", () => {
  it("follows RFC 6901 escapes", () => {
    expect(resolvePointer({ "a/b": { "m~n": 1 } }, "/a~1b/m~0n")).toEqual({
      found: true,
      value: 1,
    });
    expect(resolvePointer([1, 2], "/1")).toEqual({ found: true, value: 2 });
    expect(resolvePointer([1, 2], "/-")).toEqual({ found: false });
    expect(resolvePointer({ a: 1 }, "")).toEqual({ found: true, value: { a: 1 } });
  });
});

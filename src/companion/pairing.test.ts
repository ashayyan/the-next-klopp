// @vitest-environment node
// The Libero pairing row (ADR 0030, BUD-01, T-17-03): stored in settings, checked on read, never in
// a progress export, and kept across an import.
import "../progress/filereader-shim.ts";
import { describe, expect, it } from "vitest";
import { applyImport, exportProgress, parseImport } from "../progress/export.ts";
import { testStore } from "../progress/testing.ts";
import { cleanToken, forgetPairing, readPairing, savePairing } from "./pairing.ts";

// Built from parts so no literal looks like a real secret (guard-files); 43 base64url characters.
const TOKEN = `${"abcdefghij".repeat(4)}-_Z`;

describe("companion pairing", () => {
  it("cleans a pasted token and refuses anything else", () => {
    expect(TOKEN).toHaveLength(43);
    expect(cleanToken(`  ${TOKEN}\n`)).toBe(TOKEN);
    expect(cleanToken(TOKEN.slice(1))).toBeNull();
    expect(cleanToken(`${TOKEN}!`)).toBeNull();
    expect(cleanToken("")).toBeNull();
  });

  it("stores, reads and forgets the pairing", async () => {
    const store = await testStore();
    expect(await readPairing(store)).toBeNull();
    expect(await savePairing(TOKEN, store)).toBe(true);
    expect((await readPairing(store))?.token).toBe(TOKEN);
    await forgetPairing(store);
    expect(await readPairing(store)).toBeNull();
  });

  it("refuses to store a malformed token", async () => {
    const store = await testStore();
    expect(await savePairing("short", store)).toBe(false);
    expect(await readPairing(store)).toBeNull();
  });

  it("never puts the token in a progress export", async () => {
    const store = await testStore();
    await store.settings.put({ key: "focus", value: true });
    await savePairing(TOKEN, store);
    for (const stampLastExport of [false, true]) {
      const file = await exportProgress({ store, stampLastExport });
      expect(JSON.stringify(file)).not.toContain(TOKEN);
      const settings = file.data.data.find((e) => e.tableName === "settings");
      expect(settings?.rows.some((r) => (r as { key: string }).key === "focus")).toBe(true);
    }
  });

  it("keeps this device's pairing across an import and ignores one inside a file", async () => {
    const source = await testStore();
    await source.settings.put({ key: "focus", value: true });
    const file = await exportProgress({ store: source });
    // A crafted file that smuggles another token.
    const other = "Z".repeat(43);
    const settings = file.data.data.find((e) => e.tableName === "settings");
    (settings?.rows ?? ([] as unknown[])).push({
      key: "companion",
      value: { token: other, pairedAt: "2026-12-04T00:00:00.000Z" },
    });
    const parsed = await parseImport(new Blob([JSON.stringify(file)]));
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const target = await testStore();
    await savePairing(TOKEN, target);
    await applyImport(parsed.data, target);
    expect((await readPairing(target))?.token).toBe(TOKEN);
    expect((await target.settings.get("focus"))?.value).toBe(true);

    const unpaired = await testStore();
    await applyImport(parsed.data, unpaired);
    expect(await readPairing(unpaired)).toBeNull();
  });
});

// Test-only (never imported by app code; src/progress/lazy-imports.test.ts scopes the app files):
// dexie-export-import checks `'FileReaderSync' in self` when it is imported and builds a
// `FileReader` inside `importInto`. A Node test has neither. This shim defines `self` and a
// FileReader that reads the Blob through `blob.arrayBuffer()` (06-RESEARCH "Pattern 2").
// Import it BEFORE any module that imports dexie-export-import: ESM evaluates imports in order.
const scope = globalThis as unknown as Record<string, unknown>;

class ShimFileReader {
  result: ArrayBuffer | string | null = null;
  error: unknown = null;
  onload: ((event: { target: ShimFileReader }) => void) | null = null;
  onerror: ((event: { target: ShimFileReader }) => void) | null = null;
  onabort: (() => void) | null = null;

  readAsArrayBuffer(blob: Blob): void {
    blob.arrayBuffer().then(
      (buffer) => {
        this.result = buffer;
        this.onload?.({ target: this });
      },
      (error: unknown) => {
        this.error = error;
        this.onerror?.({ target: this });
      },
    );
  }

  readAsText(blob: Blob): void {
    blob.text().then(
      (text) => {
        this.result = text;
        this.onload?.({ target: this });
      },
      (error: unknown) => {
        this.error = error;
        this.onerror?.({ target: this });
      },
    );
  }
}

scope.self ??= globalThis;
scope.FileReader ??= ShimFileReader;

// @vitest-environment node
// The storage-error states shared by home and /progress (06-UI-SPEC "Storage errors on home and
// /progress"): one muted line without IndexedDB, one danger panel when another tab holds an upgrade.
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import { BlockedPanel, UnavailableLine } from "./storageStatus.tsx";

const render = (node: React.ReactNode) => renderToStaticMarkup(<MemoryRouter>{node}</MemoryRouter>);

describe("storage status", () => {
  it("says progress lasts until the window closes, as a quiet status line", () => {
    const html = render(<UnavailableLine className="text-label" />);
    expect(html).toContain('role="status"');
    expect(html).toContain('data-storage-status="unavailable"');
    expect(html).toContain(
      "Progress can’t be saved in this window, so it lasts until you close it. Open the app in a normal window to keep it.",
    );
    expect(html).not.toContain("danger");
  });

  it("shows the danger panel with one Reload page action, as h1 or h2", () => {
    const page = render(<BlockedPanel headingLevel={1} />);
    expect(page).toMatch(/<h1[^>]*>The app was updated in another tab<\/h1>/);
    const inPage = render(<BlockedPanel headingLevel={2} />);
    expect(inPage).toMatch(/<h2[^>]*>The app was updated in another tab<\/h2>/);
    for (const html of [page, inPage]) {
      expect(html).toContain('data-tone="danger"');
      expect(html).toContain("Close the other tabs of The Next Klopp, then reload this page.");
      expect(html).toMatch(/data-variant="primary"[^>]*>Reload page</);
    }
  });
});

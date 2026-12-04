// The two quiet lines of "Your data" (06-UI-SPEC "Progress /progress" item 4, D-05): the backup
// reminder appears only 14 or more days after the last export (or with no export and at least one
// study day), and the persist line only when the browser refused `navigator.storage.persist()`.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { BackupInfo } from "../../progress/backup.ts";
import { setNowForWalker } from "../../progress/clock.ts";
import { ToastProvider } from "../../ui/Toast.tsx";
import { BackupSection, failureBody, INSTALL_LINE } from "./BackupSection.tsx";

const NOW = new Date("2026-12-10T06:00:00.000Z");
const daysBefore = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString();

function render(info: BackupInfo): string {
  setNowForWalker(NOW);
  try {
    return renderToStaticMarkup(
      <ToastProvider>
        <BackupSection info={info} onChanged={() => undefined} headingElement={() => null} />
      </ToastProvider>,
    );
  } finally {
    setNowForWalker(null);
  }
}

const base: BackupInfo = { lastExportAt: null, persist: null, studyDays: 0 };

describe("BackupSection lines", () => {
  it("shows the reminder 14 days after the last export and not at 13", () => {
    expect(render({ ...base, lastExportAt: daysBefore(14), studyDays: 3 })).toContain(
      "data-backup-reminder",
    );
    expect(render({ ...base, lastExportAt: daysBefore(20), studyDays: 3 })).toContain(
      "A fresh backup keeps your progress safe if this browser’s data is cleared.",
    );
    expect(render({ ...base, lastExportAt: daysBefore(13), studyDays: 3 })).not.toContain(
      "data-backup-reminder",
    );
  });

  it("shows the reminder with no export once a study day exists, and not before", () => {
    expect(render({ ...base, studyDays: 1 })).toContain("data-backup-reminder");
    expect(render(base)).not.toContain("data-backup-reminder");
    expect(render(base)).toContain("No backup yet.");
  });

  it("shows the persist line only when the browser refused", () => {
    const line = "This browser may clear stored data when space runs low. Export keeps a copy.";
    expect(render({ ...base, persist: "refused" })).toContain(line);
    expect(render({ ...base, persist: "granted" })).not.toContain("data-backup-persist");
    expect(render(base)).not.toContain("data-backup-persist");
  });
});

describe("failureBody (WR-A04, WR-C05)", () => {
  it("does not call a file damaged when the browser could not store or read it", () => {
    const wrote = failureBody({ ok: false, reason: "write-failed" });
    expect(wrote).toContain("could not be saved in this browser");
    expect(wrote).not.toMatch(/damaged/i);
    const read = failureBody({ ok: false, reason: "read-failed" });
    expect(read).toContain("could not be read");
    expect(read).not.toMatch(/damaged|isn.t a/i);
  });
});

describe("BackupSection install line (PH-04)", () => {
  it("says once, calmly, that a Home Screen app keeps progress on iPhone", () => {
    const html = render(base);
    expect(html).toContain("data-backup-install");
    expect(INSTALL_LINE).toContain("7 days");
    expect(INSTALL_LINE).toContain("Add to Home Screen");
    expect(INSTALL_LINE).not.toMatch(/!|missed|lose|lost/i);
  });
});

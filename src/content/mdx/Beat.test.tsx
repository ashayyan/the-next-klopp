// @vitest-environment node
// `<Beat>` (08.1-14, ADR 0039): the case-study text step with its figure-state button. Static
// markup covers the render contract; the scroll path is BeatScrub + beats.ts, tested apart.

import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Beat, SHOW_ON_PITCH } from "./Beat.tsx";
import { CaseStudyProvider } from "./CaseStudyProvider.tsx";

function renderBeats(children: React.ReactNode): string {
  return renderToStaticMarkup(
    <CaseStudyProvider targetRef={createRef<HTMLElement>()}>{children}</CaseStudyProvider>,
  );
}

describe("Beat in a case-study step", () => {
  it("renders its label, its text and a quiet 'Show this on the pitch' button per beat", () => {
    const html = renderBeats(
      <>
        <Beat t="0" label="The pass">
          <p>The ball leaves the boot.</p>
        </Beat>
        <Beat t="3" label="The touch">
          <p>The attacker plays it.</p>
        </Beat>
      </>,
    );
    expect(html).toContain("The ball leaves the boot.");
    expect(html).toContain("The attacker plays it.");
    expect(html).toContain("The pass");
    expect(html).toContain("The touch");
    expect(html.match(new RegExp(SHOW_ON_PITCH, "g")) ?? []).toHaveLength(2);
    expect(html).toContain('data-beat="0"');
    expect(html).toContain('data-beat="3"');
  });

  it("renders no button outside a case-study step, but keeps the text", () => {
    const html = renderToStaticMarkup(
      <Beat t="1" label="Alone">
        <p>Words still read.</p>
      </Beat>,
    );
    expect(html).toContain("Words still read.");
    expect(html).not.toContain(SHOW_ON_PITCH);
  });
});

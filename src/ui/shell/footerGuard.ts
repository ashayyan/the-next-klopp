// The footer guard's pure core (07-16, D-14), used by ShellFooter.test.tsx. It reads route sources as
// text, so it needs no DOM and no file access of its own; nothing in the app imports it, so it never
// reaches a bundle. A shell page is a file under src/routes that renders the AppBar; each must also
// render the ShellFooter except the paths named in FOOTER_EXEMPT, each with its reason.

/** Shell pages that render the AppBar and are deliberately left without the footer, each with its reason. */
export const FOOTER_EXEMPT: Readonly<Record<string, string>> = {
  "src/routes/route-error.tsx":
    "error boundary of every route, lesson routes included; statically imported into the shell entry",
};

export const ROUTES = "src/routes";

/** Source with block and line comments removed (a `//` right after a colon stays: it is a URL). */
function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\w"'`])\/\/.*$/gm, "$1");
}

export const rendersAppBar = (source: string) => /<AppBar[\s/>]/.test(stripComments(source));
export const rendersFooter = (source: string) => /<ShellFooter[\s/>]/.test(stripComments(source));

/**
 * The problems of a set of route sources (path to text): a page with the AppBar and no footer that
 * is not exempt, an exempt path that is missing, no longer renders the AppBar or now has the footer,
 * and any lesson page (`src/routes/learn/`) that renders the footer.
 */
export function footerProblems(
  sources: Readonly<Record<string, string>>,
  exempt: Readonly<Record<string, string>> = FOOTER_EXEMPT,
): string[] {
  const problems: string[] = [];
  for (const [path, source] of Object.entries(sources)) {
    if (path.startsWith(`${ROUTES}/learn/`) && rendersFooter(source)) {
      problems.push(`${path}: a lesson page must not render ShellFooter`);
    }
    if (rendersAppBar(source) && !rendersFooter(source) && !Object.hasOwn(exempt, path)) {
      problems.push(`${path}: renders AppBar without ShellFooter`);
    }
  }
  for (const path of Object.keys(exempt)) {
    const source = sources[path];
    if (source === undefined) {
      problems.push(
        `${path}: is exempt from the footer but does not exist; remove it from FOOTER_EXEMPT`,
      );
    } else if (!rendersAppBar(source)) {
      problems.push(
        `${path}: is exempt from the footer but no longer renders AppBar; remove it from FOOTER_EXEMPT`,
      );
    } else if (rendersFooter(source)) {
      problems.push(
        `${path}: is exempt from the footer but renders ShellFooter; remove it from FOOTER_EXEMPT`,
      );
    }
  }
  return problems;
}

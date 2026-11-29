// Gives the source chips of a Start Here page their registry entries (07-05, Pitfall 8). The lesson
// frame provides a claim scope per screen; outside a lesson the default scope reads the shell slice,
// which holds only what included lessons cite. This provider swaps in the slice of `virtual:tnk-start`,
// so a chip on the intro (and later the map and the Role Map) opens its source without growing home.
import { type ReactNode, useMemo } from "react";
import { ClaimScopeContext } from "../../content/mdx/claimContext.ts";
import { startScope } from "../../placement/content.ts";

export function StartScope({
  citations,
  children,
}: {
  /** Registry ids cited on the page, in the order their chips are numbered. */
  citations: readonly string[];
  children: ReactNode;
}) {
  const scope = useMemo(() => startScope(citations), [citations]);
  return <ClaimScopeContext.Provider value={scope}>{children}</ClaimScopeContext.Provider>;
}

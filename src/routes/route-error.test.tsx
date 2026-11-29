// @vitest-environment node
// The route error boundary and the not-found page (05-UI-SPEC "Not-found and app error"): both show
// the app bar and lead home; the error screen shows the message only, never a stack.
import { prerenderToNodeStream } from "react-dom/static";
import { createMemoryRouter, type RouteObject, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { buildRoutes } from "../routes.ts";
import RouteError from "./route-error.tsx";

async function renderRoutes(routes: RouteObject[], path: string): Promise<string> {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const end = Date.now() + 10_000;
  while (!router.state.initialized || router.state.navigation.state !== "idle") {
    if (Date.now() > end) throw new Error("router did not settle");
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  const { prelude } = await prerenderToNodeStream(<RouterProvider router={router} />);
  let html = "";
  for await (const chunk of prelude) html += chunk.toString();
  return html;
}

const Empty = () => null;
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("not-found", () => {
  it("names the path and offers the way home", async () => {
    const html = await renderRoutes(buildRoutes({ includeDev: false }), "/nope");
    expect(html).toMatch(/<h1[^>]*>Page not found<\/h1>/);
    expect(html).toContain(
      "There\u2019s no page at /nope. The link may have a typo, or the page has moved.",
    );
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Back to home</);
    expect(html).toMatch(/<a[^>]*href="\/tracks"[^>]*>Browse the tracks<\/a>/);
    expect(html).toContain("<header");
    expect(html).toMatch(/<main[^>]*id="content"/);
  });

  it("renders the path as escaped text, never as markup", async () => {
    const html = await renderRoutes(buildRoutes({ includeDev: false }), "/a&b<c");
    expect(html).toContain("/a&amp;b");
    expect(html).not.toContain("/a&b");
  });
});

describe("RouteError", () => {
  const failing: RouteObject[] = [
    {
      path: "/",
      loader: () => {
        throw new Error("The lesson chunk failed to load");
      },
      Component: Empty,
      ErrorBoundary: RouteError,
    },
  ];

  it("shows the error screen with Reload page and the message only", async () => {
    const html = await renderRoutes(failing, "/");
    expect(html).toMatch(/<h1[^>]*>This page hit an error<\/h1>/);
    expect(html).toContain(
      "Reload the page. If it happens again, copy the address and the details below into your next build session.",
    );
    expect(count(html, 'data-variant="primary"')).toBe(1);
    expect(html).toMatch(/data-variant="primary"[^>]*>Reload page</);
    expect(html).toMatch(/<details[^>]*>\s*<summary[^>]*>Error details<\/summary>/);
    expect(html).toContain("The lesson chunk failed to load");
    expect(html).toContain("border-danger");
    expect(html).toContain("<header");
  });

  it("keeps the details closed and never prints a stack", async () => {
    const html = await renderRoutes(failing, "/");
    expect(html).not.toMatch(/<details[^>]*\sopen/);
    expect(html).not.toContain("    at ");
  });

  it("escapes a message that contains markup", async () => {
    const html = await renderRoutes(
      [
        {
          path: "/",
          loader: () => {
            throw new Error("<b>bold</b>");
          },
          Component: Empty,
          ErrorBoundary: RouteError,
        },
      ],
      "/",
    );
    expect(html).not.toContain("<b>bold</b>");
    expect(html).toContain("&lt;b&gt;bold&lt;/b&gt;");
  });
});

describe("buildRoutes error boundaries", () => {
  it("puts an ErrorBoundary on every route, dev and study", () => {
    for (const includeDev of [true, false]) {
      for (const route of buildRoutes({ includeDev })) {
        expect(route.ErrorBoundary, `route ${route.path}`).toBeTypeOf("function");
      }
    }
  });
});

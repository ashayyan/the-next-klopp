import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter } from "react-router";
import { RouterProvider } from "react-router/dom";
import "./index.css";
import { buildRoutes } from "./routes.ts";
import { ToastProvider, ToastViewport } from "./ui/Toast.tsx";

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Missing #root element in index.html");
}
const root = rootElement;

async function start(): Promise<void> {
  // The walker seed and clock hooks (D-07) exist only in the fixtures build: the condition is a
  // build-time constant, so the study and Vercel builds drop this branch and the module with it.
  if (import.meta.env.VITE_INCLUDE_FIXTURES === "1") {
    const { applyWalkerHooks } = await import("./progress/walker-hooks.ts");
    await applyWalkerHooks(window.location);
  }

  const router = createBrowserRouter(buildRoutes({ includeDev: import.meta.env.DEV }));

  // One app-wide toast provider: short, polite confirmations that go away by themselves after 4 s.
  createRoot(root).render(
    <StrictMode>
      <ToastProvider timeout={4000}>
        <RouterProvider router={router} />
        <ToastViewport />
      </ToastProvider>
    </StrictMode>,
  );
}

void start();

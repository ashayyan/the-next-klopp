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

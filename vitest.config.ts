import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      include: [
        "src/**/*.test.{ts,tsx}",
        "scripts/**/*.test.ts",
        "schemas/**/*.test.ts",
        "companion/**/*.test.ts",
      ],
      environment: "node",
    },
  }),
);

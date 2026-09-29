import { defineConfig } from "vitest/config";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@server": resolve(__dirname),
    },
  },
  test: {
    globals: true,
    environment: "node",
    include: ["test/**/*.test.js"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "./coverage",
      include: [
        "controller/**/*.js",
        "errors/**/*.js",
        "factory/**/*.js",
        "util/ShoppingValidator.js",
        "external/**/*.js",
      ],
      exclude: [
        "node_modules/**",
        "test/**",
        "db/**",
        "model/**",
        "routes/**",
        "server.js",
        "app.js",
        "index.js",
        "util/Logger.js",
        "util/constVar.js",
        "controller/RevenueController.js",
      ],
    },
  },
});


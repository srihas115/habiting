import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
export default defineConfig({
  root: fileURLToPath(new URL("../", import.meta.url)),
  resolve: {
    alias: {
      "server-only": fileURLToPath(
        new URL("../node_modules/server-only/empty.js", import.meta.url),
      ),
    },
  },
  test: {
    include: ["src/**/*.dbtest.ts"],
    environment: "node",
    fileParallelism: false,
  },
});

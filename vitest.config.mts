import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      // "server-only" throws outside the React server bundle; tests run in plain Node.
      "server-only": fileURLToPath(new URL("./tests/empty.ts", import.meta.url)),
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["tests/unit/**/*.test.ts"] } },
      {
        extends: true,
        // Needs a running local Supabase; files share one database, so they run one at a time.
        test: { name: "rbac", include: ["tests/rbac/**/*.test.ts"], fileParallelism: false },
      },
    ],
  },
});

import { defineConfig } from "@playwright/test";
import { join } from "node:path";

// Own ports, database, and build folder, so the tests also work while the app is running.
const FRONTEND_PORT = 3100;
const BACKEND_PORT = 8100;
const APP_URL = `http://localhost:${FRONTEND_PORT}`;
export const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`;
const root = join(__dirname, "..");
const next = "node node_modules/next/dist/bin/next";

export default defineConfig({
  testDir: ".",
  outputDir: "../test-results",
  // The tests share one database.
  workers: 1,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: APP_URL,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command:
        "uv run --frozen --directory backend python -m accountable.cli.reset --yes && " +
        "uv run --frozen uvicorn accountable.main:app --app-dir backend " +
        // As in scripts/dev.mjs, the backend keeps idle connections longer than the proxy.
        `--host 127.0.0.1 --port ${BACKEND_PORT} --timeout-keep-alive 75`,
      cwd: root,
      url: `${BACKEND_URL}/openapi.json`,
      reuseExistingServer: false,
      env: {
        ACCOUNTABLE_DB_PATH: "data/e2e/accountable.db",
        ACCOUNTABLE_TEST_ORIGINS: `${APP_URL},http://127.0.0.1:${FRONTEND_PORT}`,
      },
    },
    {
      command: `${next} build frontend && ${next} start frontend -H 127.0.0.1 -p ${FRONTEND_PORT}`,
      cwd: root,
      url: APP_URL,
      reuseExistingServer: false,
      timeout: 300_000,
      env: {
        // Rewrites are fixed when the app is built.
        API_URL: BACKEND_URL,
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_TELEMETRY_DISABLED: "1",
      },
    },
  ],
});

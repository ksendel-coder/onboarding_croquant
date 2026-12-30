import { resolve } from "node:path";
import { defineConfig } from "@playwright/test";

const repoRoot = resolve(import.meta.dirname, "..");
const baseURL = "http://127.0.0.1:5191";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL, trace: "retain-on-failure" },
  webServer: {
    command: "go run ./onboarding/cmd",
    cwd: repoRoot,
    url: `${baseURL}/v1/health`,
    timeout: 120_000,
    env: {
      ONBOARDING_CONFIG_NAME: "render",
      ONBOARDING_CONFIG_PATH: resolve(repoRoot, "deploy"),
      ONBOARDING_SERVER_ADDRESS: "127.0.0.1:5191",
      ONBOARDING_SERVER_FRONTEND_DIR: resolve(repoRoot, "frontend/dist"),
    },
  },
});

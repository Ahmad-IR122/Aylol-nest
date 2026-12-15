import { defineConfig, devices } from "@playwright/test";

/**
 * Aylol Nest end-to-end test configuration.
 *
 * BASE_URL defaults to production. Point it at a preview deployment or
 * `http://localhost:3000` to test other environments:
 *   BASE_URL=http://localhost:3000 npx playwright test
 */
const BASE_URL = process.env.BASE_URL ?? "https://aylol-nest.vercel.app";
const isCI = !!process.env.CI;

// Specs that only make sense for the desktop header / layout.
const DESKTOP_ONLY = ["**/navigation.spec.ts", "**/theme.spec.ts", "**/i18n.spec.ts"];
// Specs that should run on phones as well.
const MOBILE_SPECS = [
  "**/smoke.spec.ts",
  "**/mobile.spec.ts",
  "**/product.spec.ts",
  "**/cart.spec.ts",
  "**/checkout.spec.ts",
  "**/contact.spec.ts",
];

export default defineConfig({
  testDir: "./tests",
  outputDir: "./test-results",
  fullyParallel: true,
  forbidOnly: isCI,
  // The target is a live deployment, so allow one retry for network blips.
  retries: isCI ? 2 : 1,
  // Be gentle with the production site and its database.
  workers: isCI ? 2 : 4,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: isCI
    ? [["github"], ["html", { open: "never" }], ["junit", { outputFile: "test-results/junit.xml" }]]
    : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    locale: "en-US",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    // ---- Desktop browsers -------------------------------------------------
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
      testIgnore: ["**/api.spec.ts", "**/mobile.spec.ts"],
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } },
      testIgnore: ["**/api.spec.ts", "**/mobile.spec.ts", "**/a11y.spec.ts"],
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } },
      testIgnore: ["**/api.spec.ts", "**/mobile.spec.ts", "**/a11y.spec.ts"],
    },
    // ---- Phones -----------------------------------------------------------
    {
      name: "mobile-chrome",
      use: { ...devices["Pixel 7"] },
      testMatch: MOBILE_SPECS,
      testIgnore: DESKTOP_ONLY,
    },
    {
      name: "mobile-safari",
      use: { ...devices["iPhone 14"] },
      testMatch: MOBILE_SPECS,
      testIgnore: DESKTOP_ONLY,
    },
    // ---- HTTP API (no browser) -------------------------------------------
    {
      name: "api",
      testMatch: ["**/api.spec.ts"],
    },
  ],
});

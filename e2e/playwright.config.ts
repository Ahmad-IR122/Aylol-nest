import { defineConfig, devices } from "@playwright/test";
import dotenv from "dotenv";

import { ADMIN_STATE } from "./utils/admin";
import { CUSTOMER_STATE } from "./utils/customer";

// Load e2e/.env (gitignored) for local runs; CI passes real env vars.
dotenv.config({ path: `${__dirname}/.env`, quiet: true });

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
// Admin specs need a signed-in session; only the admin projects run them.
const ADMIN_SPECS = ["**/admin.setup.ts", "**/admin.spec.ts"];
// Signed-in customer specs; only the customer projects run them.
const CUSTOMER_SPECS = ["**/customer.setup.ts", "**/customer.spec.ts"];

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
      testIgnore: ["**/api.spec.ts", "**/mobile.spec.ts", ...ADMIN_SPECS, ...CUSTOMER_SPECS],
    },
    {
      name: "firefox",
      use: { ...devices["Desktop Firefox"], viewport: { width: 1440, height: 900 } },
      testIgnore: ["**/api.spec.ts", "**/mobile.spec.ts", "**/a11y.spec.ts", ...ADMIN_SPECS, ...CUSTOMER_SPECS],
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"], viewport: { width: 1440, height: 900 } },
      testIgnore: ["**/api.spec.ts", "**/mobile.spec.ts", "**/a11y.spec.ts", ...ADMIN_SPECS, ...CUSTOMER_SPECS],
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
    // ---- Admin dashboard (signed in) -------------------------------------
    // Set E2E_ADMIN_EMAIL / E2E_ADMIN_PASSWORD; skipped otherwise.
    {
      name: "admin-setup",
      testMatch: ["**/admin.setup.ts"],
      // A retry would sign in again and send another verification email.
      retries: 0,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "admin",
      testMatch: ["**/admin.spec.ts"],
      dependencies: ["admin-setup"],
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        storageState: ADMIN_STATE,
        // Keep the trace of the failing attempt itself, so a one-off error such as
        // React #418 (hydration mismatch) is recorded even if the retry passes.
        trace: "retain-on-first-failure",
      },
    },
    // ---- Signed-in customer (non-admin) ---------------------------------
    // Set E2E_USER_EMAIL / E2E_USER_PASSWORD; skipped otherwise.
    {
      name: "customer-setup",
      testMatch: ["**/customer.setup.ts"],
      retries: 0,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "customer",
      testMatch: ["**/customer.spec.ts"],
      dependencies: ["customer-setup"],
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
        storageState: CUSTOMER_STATE,
        trace: "retain-on-first-failure",
      },
    },
    // ---- HTTP API (no browser) -------------------------------------------
    {
      name: "api",
      testMatch: ["**/api.spec.ts"],
    },
  ],
});

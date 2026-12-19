import path from "node:path";

import type { Page } from "@playwright/test";

import type { Credentials } from "./clerk";

/** Where the customer sign-in session is saved. Gitignored: it works like a password. */
export const CUSTOMER_STATE = path.join(__dirname, "..", ".auth", "customer.json");

/** Customer (non-admin) test credentials from the environment, or null when not configured. */
export function customerCredentials(): Credentials | null {
  const email = process.env.E2E_USER_EMAIL?.trim();
  const password = process.env.E2E_USER_PASSWORD;
  return email && password ? { email, password } : null;
}

export type ApiResult = { status: number; body: unknown };

/**
 * Calls the app's API from inside the page, so the request carries the browser's
 * fresh Clerk session (the short-lived session cookie in a saved storage state
 * may already have expired, and Clerk refreshes it in the page).
 */
export async function pageApi(page: Page, method: string, url: string, body?: unknown): Promise<ApiResult> {
  return page.evaluate(
    async ({ method, url, body }) => {
      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: body === undefined ? {} : { "content-type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const text = await res.text();
      let parsed: unknown = text;
      try {
        parsed = JSON.parse(text);
      } catch {
        // Not JSON: keep the raw text.
      }
      return { status: res.status, body: parsed };
    },
    { method, url, body },
  );
}

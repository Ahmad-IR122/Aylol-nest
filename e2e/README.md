# Aylol Nest – End-to-End Test Automation

Playwright test suite for the Aylol Nest storefront (<https://aylol-nest.vercel.app/en>).
It covers the full shopper journey in English and Arabic, on desktop and phones,
plus the public HTTP API and basic accessibility / SEO checks.

## Quick start

```bash
cd e2e
npm install
npx playwright install --with-deps   # first time only: downloads browsers
npm test                             # Chromium + Pixel 7 + API
npm run report                       # open the HTML report
```

On Windows PowerShell set variables like this: `$env:BASE_URL="http://localhost:3000"; npx playwright test`.

## Scripts

| Command | What it runs |
| --- | --- |
| `npm test` | Desktop Chromium, mobile Chrome (Pixel 7) and API tests |
| `npm run test:all` | Every project: Chromium, Firefox, WebKit, Pixel 7, iPhone 14, API |
| `npm run test:smoke` | Only tests tagged `@smoke` (fast health check) |
| `npm run test:mobile` | Pixel 7 + iPhone 14 |
| `npm run test:api` | HTTP API only (no browser) |
| `npm run test:admin` | Admin dashboard, signed in (needs the admin env vars below) |
| `npm run test:headed` | Chromium with a visible browser |
| `npm run test:ui` | Playwright UI mode (watch, time-travel debugging) |
| `npm run test:local` | Against `http://localhost:3000` (run `npm run dev` in `app/` first) |

Run a single file or test: `npx playwright test tests/checkout.spec.ts -g "Jerusalem"`.

## What is covered

| Spec | Area |
| --- | --- |
| `smoke.spec.ts` | Every public page returns < 400, has the right title, h1, header, footer, no console errors; root redirects to a locale; no broken images |
| `home.spec.ts` | Hero, CTAs, benefits, featured/new-arrival cards, card → product, Explore banner |
| `navigation.spec.ts` | Header links + `aria-current`, logo, bag, sign-in; all footer links, socials, contact info; 404 product page; Coming Soon fallback |
| `catalog.spec.ts` | Boys / Girls / Babies / New Arrivals / Explore grids, card content, prices, pagination (next / previous / out of range / invalid values) |
| `product.spec.ts` | Product details, breadcrumb, size → colour gating, quantity limits vs stock, Add to Cart, Buy Now, details accordion, related products |
| `cart.spec.ts` | Bag drawer and `/cart` page: quantities, line + subtotal maths, remove, Clear cart, empty state, persistence on reload, isolation between visitors |
| `checkout.spec.ts` | Form, region list vs `/api/shipping`, shipping fee + total maths for each region, client validation, phone format, request payload + idempotency key, mocked 201 / 400 / 401 / 500 responses |
| `contact.spec.ts` | Fields, honeypot, every validation message, mocked success / 429 / 500 / 400 |
| `content.spec.ts` | FAQ accordion, live shipping fees, answer links; exchange policy |
| `i18n.spec.ts` | EN ⇄ AR switching, RTL/LTR, Arabic nav keeps locale, Arabic pages |
| `theme.spec.ts` | Dark-mode toggle, persistence across reloads and pages |
| `auth.spec.ts` | Clerk sign-in / sign-up, protected `/orders`, `/account`, `/admin/*` redirect guests, bad credentials |
| `api.spec.ts` | Health, shipping schema, guest cart, checkout + contact validation, every admin endpoint returns 401/403, webhook rejects unsigned calls |
| `admin.spec.ts` | Signed-in admin: every admin page in EN/AR, sidebar, overview totals, order search / status filter / pager / details dialog, product form, customer details, shipping. Read-only |
| `mobile.spec.ts` | Mobile menu behaviour, no horizontal overflow from 320px to 1440px, 44px tap targets |
| `a11y.spec.ts` | axe-core WCAG 2.1 AA scan on key pages, keyboard reachability, focus indicator |
| `seo.spec.ts` | Single h1, meta description, alt text, favicon, unique product titles, load timing |

## Safe to run against production

The suite never creates real orders or sends real contact messages by default:
the final `POST /api/checkout` and `POST /api/contact` calls are intercepted with
`page.route()` and answered with mocked responses. Adding items to a bag is safe
because bags are per-visitor and do not reserve stock.

Two opt-in tests do hit the real endpoints. Enable them only against staging or local:

```bash
E2E_PLACE_REAL_ORDER=1 E2E_SEND_REAL_CONTACT=1 BASE_URL=http://localhost:3000 npx playwright test
```

## Known findings (marked `test.fixme`)

These tests describe behaviour the site does not have yet. Change `test.fixme` to
`test` once fixed:

1. **Soft 404**: unknown URLs such as `/en/anything` return HTTP 200 with a "Coming Soon" page, so search engines can index them.
2. **Pager overflow**: `/en/boys?page=99` shows "Page 99 of 2" instead of clamping or returning 404.

Also seen while exploring (not a test failure): the production site loads Clerk with
**development keys** (console warning "Clerk has been loaded with development keys"),
which have strict usage limits. Switch to production keys in Vercel.

## Project layout

```
e2e/
├── playwright.config.ts   # projects, base URL, retries, reporters
├── fixtures/test.ts       # extended `test` with page objects + console-error collector
├── pages/                 # Page Object Model (Header, Home, Product, CartDrawer, CartPage, Checkout, Contact)
├── utils/test-data.ts     # pages, regions, customer data, price helpers
└── tests/*.spec.ts        # the specs listed above
```

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `BASE_URL` | `https://aylol-nest.vercel.app` | Site under test |
| `E2E_PRODUCT_SLUG` / `E2E_PRODUCT_NAME` | `demo-newborn-sets-striped` / `Striped Newborn Two-Piece Set` | Product used by cart + checkout flows |
| `E2E_PLACE_REAL_ORDER` | unset | Enables the real-order test |
| `E2E_SEND_REAL_CONTACT` | unset | Enables the real contact-form test |
| `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` | unset | Admin test account; admin tests are skipped without them |

If the demo catalogue changes, point `E2E_PRODUCT_SLUG` at any product with at least
one in-stock size/colour.

## Admin dashboard tests

The `admin` project signs in once (`tests/admin.setup.ts`), saves the session to
`.auth/admin.json` (gitignored) and reuses it for `tests/admin.spec.ts`.

1. Create a **dedicated test user** in Clerk with a password. Don't use a personal account.
   While the site runs Clerk development keys, give it an email containing `+clerk_test`
   (for example `admin+clerk_test@example.com`): Clerk then accepts the code `424242`
   for any email-verification step, so the test never needs an inbox.
2. Set that user's `role` to `"admin"` in the MongoDB `users` collection.
3. Put the credentials in `e2e/.env` (gitignored, loaded automatically):
   ```
   E2E_ADMIN_EMAIL=admin+clerk_test@example.com
   E2E_ADMIN_PASSWORD=...
   ```
   In CI, add them as repository secrets with the same names.
4. Run `npm run test:admin`.

Using an account with a real inbox instead? Run the sign-in once with a visible browser and
type the emailed code yourself; the saved session is then reused until it expires:
`$env:E2E_ADMIN_MANUAL_CODE="1"; npx playwright test --project=admin --headed --retries=0`

The admin tests only read: they open forms and dialogs but never save, edit, delete or
change an order status, so they are safe against production.

## CI

The GitHub Actions workflow lives at `.github/workflows/e2e.yml`. It runs the suite
after every successful "Aylol Nest Deploy" run, daily, and on demand (Actions →
"Aylol Nest E2E" → Run workflow), and uploads the HTML report as an artifact.
The admin tests run only when the `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`
repository secrets are set.

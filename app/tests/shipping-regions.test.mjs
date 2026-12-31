import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, mock, test } from "node:test";
import mongoose from "mongoose";

const sourceRoot = new URL("../src/", import.meta.url);
process.env.MONGODB_URI = "mongodb://localhost:27017/shipping-test-not-connected";
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "server-only") return { url: "test:server-only", shortCircuit: true };
    if (specifier.startsWith("@/"))
      return { url: new URL(`${specifier.slice(2)}.ts`, sourceRoot).href, shortCircuit: true };
    if (specifier.startsWith(".") && context.parentURL?.startsWith(sourceRoot.href))
      return nextResolve(specifier.endsWith(".ts") ? specifier : `${specifier}.ts`, context);
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (url === "test:server-only")
      return { format: "module", source: "export {};", shortCircuit: true };
    return nextLoad(url, context);
  },
});

const { getShippingRegions } = await import("../src/lib/shipping/server.ts");
const { ShippingZone } = await import("../src/models/ShippingZone.ts");
const { siteOrigin } = await import("../src/lib/seo/site-origin.ts");

const zone = (slug, en) => ({
  _id: slug,
  slug,
  name: { ar: `${en} ar`, en },
  shippingFee: 20,
  isActive: true,
  updatedAt: new Date(0),
});
const complete = [
  zone("west_bank", "West Bank"),
  zone("jerusalem", "Jerusalem"),
  zone("inside_48", "48 Areas"),
];

function shippingDatabase(...reads) {
  mock.method(mongoose, "connect", async () => mongoose);
  mock.method(ShippingZone, "init", async () => ShippingZone);
  const write = mock.method(ShippingZone, "updateOne", async () => ({ acknowledged: true }));
  const read = mock.method(ShippingZone, "find", () => ({
    select() {
      return this;
    },
    sort() {
      return this;
    },
    lean: async () => reads.shift(),
  }));
  return { read, write };
}

const env = { ...process.env };
afterEach(() => {
  mock.restoreAll();
  for (const name of ["NEXT_PUBLIC_APP_URL", "VERCEL_PROJECT_PRODUCTION_URL"]) {
    if (env[name] === undefined) delete process.env[name];
    else process.env[name] = env[name];
  }
});

test("reading configured shipping regions takes one query and never writes", async () => {
  const { read, write } = shippingDatabase(complete);
  assert.equal((await getShippingRegions()).length, 3);
  assert.equal(read.mock.callCount(), 1);
  assert.equal(write.mock.callCount(), 0);
});

test("missing or legacy shipping regions are still repaired and read again", async () => {
  for (const stale of [
    [],
    complete.slice(0, 2),
    [...complete.slice(0, 2), zone("inside_48", "Inside 48")],
  ]) {
    const { read, write } = shippingDatabase(stale, complete);
    assert.equal((await getShippingRegions()).length, 3);
    assert.equal(read.mock.callCount(), 2);
    assert.ok(write.mock.callCount() > 0);
    mock.restoreAll();
  }
});

test("canonical origin never exposes localhost on a deployed site", () => {
  const origin = (app, vercel) => {
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
    if (app) process.env.NEXT_PUBLIC_APP_URL = app;
    if (vercel) process.env.VERCEL_PROJECT_PRODUCTION_URL = vercel;
    return siteOrigin();
  };
  assert.equal(origin("https://shop.test/path", "site.vercel.app"), "https://shop.test");
  assert.equal(origin("http://localhost:3000", "site.vercel.app"), "https://site.vercel.app");
  assert.equal(origin(undefined, "site.vercel.app"), "https://site.vercel.app");
  assert.equal(origin("http://localhost:3000"), "http://localhost:3000");
  assert.equal(origin("https://user:pass@shop.test"), undefined);
  assert.equal(origin("not a url"), undefined);
});

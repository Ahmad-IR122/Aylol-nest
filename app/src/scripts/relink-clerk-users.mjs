import { createClerkClient } from "@clerk/backend";
import nextEnv from "@next/env";
import mongoose from "mongoose";
import { pathToFileURL } from "node:url";

/**
 * After `clerk migrate import`, every production account has a new ID and keeps
 * its development ID as externalId. This points the matching database user at the
 * new ID, so roles, orders and carts stay with their owner.
 */
export function planRelinks(databaseUsers, clerkUsers) {
  const taken = new Set(databaseUsers.map((user) => user.clerkId));
  const byOldId = new Map(
    clerkUsers.filter((user) => user.externalId).map((user) => [user.externalId, user.id]),
  );
  const plan = { relink: [], alreadyLinked: 0, conflicts: [], missing: [] };
  const productionIds = new Set(clerkUsers.map((user) => user.id));

  for (const user of databaseUsers) {
    const newId = byOldId.get(user.clerkId);
    if (productionIds.has(user.clerkId)) plan.alreadyLinked += 1;
    else if (!newId) plan.missing.push(user);
    // A second record already uses the new ID. Merging two customers needs a person.
    else if (taken.has(newId)) plan.conflicts.push(user);
    else plan.relink.push({ _id: user._id, from: user.clerkId, to: newId });
  }
  return plan;
}

async function listClerkUsers(clerk) {
  const users = [];
  for (;;) {
    const page = await clerk.users.getUserList({
      limit: 500,
      offset: users.length,
      orderBy: "+created_at",
    });
    users.push(...page.data);
    if (!page.data.length || users.length >= page.totalCount) return users;
  }
}

async function main() {
  nextEnv.loadEnvConfig(process.cwd());
  const apply = process.argv.includes("--apply");
  const secretKey = process.env.CLERK_PRODUCTION_SECRET_KEY;
  if (!secretKey?.startsWith("sk_live_"))
    throw new Error("Set CLERK_PRODUCTION_SECRET_KEY to the Clerk production secret key.");
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set.");

  const clerkUsers = await listClerkUsers(createClerkClient({ secretKey }));
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15_000 });
  try {
    // The model marks clerkId as immutable, so this one-off change uses the raw collection.
    const users = mongoose.connection.db.collection("users");
    const databaseUsers = await users
      .find({}, { projection: { clerkId: 1, role: 1, isActive: 1 } })
      .toArray();
    const plan = planRelinks(databaseUsers, clerkUsers);

    // IDs only: no names or email addresses in the terminal.
    console.log(`Database: ${mongoose.connection.name}`);
    console.log(`To relink: ${plan.relink.length}, already linked: ${plan.alreadyLinked}`);
    for (const user of plan.missing)
      console.log(
        `No production account: ${user._id} (${user.role}, ${user.isActive ? "active" : "inactive"})`,
      );
    for (const user of plan.conflicts)
      console.log(`Conflict, not changed: ${user._id} (${user.role})`);

    if (!apply) {
      console.log("Preview only. Run again with --apply to save.");
      return;
    }
    let changed = 0;
    for (const { _id, from, to } of plan.relink) {
      const result = await users.updateOne({ _id, clerkId: from }, { $set: { clerkId: to } });
      changed += result.modifiedCount;
    }
    console.log(`Relinked ${changed} of ${plan.relink.length}.`);
    if (changed !== plan.relink.length || plan.conflicts.length) process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : "Relinking failed.");
    process.exitCode = 1;
  });
}

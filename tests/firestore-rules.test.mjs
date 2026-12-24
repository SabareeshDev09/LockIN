/**
 * LOCK IN — Firestore Security Rules Verification Suite
 *
 * Requires:
 *   npm install -D @firebase/rules-unit-testing firebase-tools
 *   firebase emulators:exec --only firestore "node tests/firestore-rules.test.mjs"
 *
 * Validates that:
 * 1. Unauthenticated requests are denied for every path.
 * 2. A different authenticated user CANNOT read, write, or delete the owner's records.
 * 3. Only the exact owner UID can access profile, dashboard, and allowlisted modules.
 * 4. Arbitrary undocumented paths are denied even for the owner.
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc } from "firebase/firestore";

const OWNER_UID = "XdaQahGxYLgkNSBVfIA4QbxxLUh1";
const OTHER_UID = "different_authenticated_user_999";

const rules = fs.readFileSync("firestore.rules", "utf8");

const testEnv = await initializeTestEnvironment({
  projectId: "lock-in-rules-test",
  firestore: { rules },
});

try {
  // Seed owner documents using admin bypass
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    const adminDb = ctx.firestore();
    await setDoc(doc(adminDb, "users", OWNER_UID, "profile", "onboarding"), {
      name: "Sabareesh",
    });
    await setDoc(doc(adminDb, "users", OWNER_UID, "modules", "body"), {
      weights: [{ date: "2026-12-24", weightKg: 110 }],
    });
    await setDoc(doc(adminDb, "users", OWNER_UID, "modules", "mind"), {
      journals: [{ id: "j1", content: "Private entry" }],
    });
    await setDoc(doc(adminDb, "users", OWNER_UID, "modules", "finance"), {
      transactions: [{ id: "tx1", amount: 500 }],
    });
  });

  const anonDb = testEnv.unauthenticatedContext().firestore();
  const otherDb = testEnv.authenticatedContext(OTHER_UID).firestore();
  const ownerDb = testEnv.authenticatedContext(OWNER_UID).firestore();

  // 1. Unauthenticated reads & writes MUST fail
  await assertFails(getDoc(doc(anonDb, "users", OWNER_UID, "profile", "onboarding")));
  await assertFails(getDoc(doc(anonDb, "users", OWNER_UID, "modules", "body")));
  await assertFails(getDoc(doc(anonDb, "users", OWNER_UID, "modules", "mind")));
  await assertFails(getDoc(doc(anonDb, "users", OWNER_UID, "modules", "finance")));
  await assertFails(
    setDoc(doc(anonDb, "users", OWNER_UID, "dashboard", "state"), { tasks: [] })
  );

  // 2. Different authenticated account MUST NOT read, write, or delete owner data
  await assertFails(getDoc(doc(otherDb, "users", OWNER_UID, "profile", "onboarding")));
  await assertFails(getDoc(doc(otherDb, "users", OWNER_UID, "modules", "body")));
  await assertFails(getDoc(doc(otherDb, "users", OWNER_UID, "modules", "mind")));
  await assertFails(getDoc(doc(otherDb, "users", OWNER_UID, "modules", "finance")));
  await assertFails(
    setDoc(doc(otherDb, "users", OWNER_UID, "modules", "finance"), { hacked: true })
  );
  await assertFails(deleteDoc(doc(otherDb, "users", OWNER_UID, "modules", "body")));
  // Other user cannot even write under their OWN UID
  await assertFails(
    setDoc(doc(otherDb, "users", OTHER_UID, "profile", "onboarding"), { name: "Other" })
  );

  // 3. Authenticated owner CAN read, write, and delete allowed owner paths
  await assertSucceeds(getDoc(doc(ownerDb, "users", OWNER_UID, "profile", "onboarding")));
  await assertSucceeds(getDoc(doc(ownerDb, "users", OWNER_UID, "modules", "body")));
  await assertSucceeds(getDoc(doc(ownerDb, "users", OWNER_UID, "modules", "mind")));
  await assertSucceeds(getDoc(doc(ownerDb, "users", OWNER_UID, "modules", "finance")));
  await assertSucceeds(
    setDoc(doc(ownerDb, "users", OWNER_UID, "dashboard", "state"), { tasks: [] })
  );
  await assertSucceeds(
    setDoc(doc(ownerDb, "users", OWNER_UID, "modules", "progress"), { updatedAt: "" })
  );
  await assertSucceeds(
    setDoc(doc(ownerDb, "users", OWNER_UID, "modules", "reminders"), { timezone: "Asia/Kolkata" })
  );
  await assertSucceeds(
    setDoc(doc(ownerDb, "users", OWNER_UID, "modules", "routines"), { steps: [] })
  );

  // 4. Undocumented paths & disallowed module IDs MUST fail even for owner
  await assertFails(setDoc(doc(ownerDb, "public", "profiles"), { leak: true }));
  await assertFails(
    setDoc(doc(ownerDb, "users", OWNER_UID, "modules", "unknown_module"), { x: 1 })
  );

  assert.ok(true);
  console.log("PASS: All single-owner Firestore security rules assertions succeeded.");
} finally {
  await testEnv.cleanup();
}

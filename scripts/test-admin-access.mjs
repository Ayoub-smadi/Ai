import assert from "node:assert/strict";
import test from "node:test";
import { isConfiguredAdminEmail, resolveAdminUser } from "../artifacts/api-server/src/lib/admin-access.ts";
import { getAdminEntitlementStatus } from "../artifacts/api-server/src/lib/admin-entitlements.ts";

const verifiedAdmin = { id: "supabase-admin-id", email: " SmadiAyoub1@Gmail.com " };

test("verified admin email is normalized before comparison", () => {
  assert.equal(isConfiguredAdminEmail(verifiedAdmin.email, "smadiayoub1@gmail.com"), true);
  assert.equal(isConfiguredAdminEmail("user@example.com", "smadiayoub1@gmail.com"), false);
});

test("valid Bearer token for the configured admin is accepted", async () => {
  const result = await resolveAdminUser("Bearer valid-token", async (token) => {
    assert.equal(token, "valid-token");
    return verifiedAdmin;
  });
  assert.deepEqual(result, { id: "supabase-admin-id" });
});

test("a verified non-admin user is not granted admin access", async () => {
  const result = await resolveAdminUser("Bearer valid-token", async () => ({ id: "regular-id", email: "user@example.com" }));
  assert.equal(result, null);
});

test("invalid tokens and malformed or missing authorization headers fail closed", async () => {
  let verificationCalls = 0;
  const invalidVerifier = async () => { verificationCalls += 1; return null; };
  assert.equal(await resolveAdminUser("Bearer expired-token", invalidVerifier), null);
  assert.equal(await resolveAdminUser("Bearer ", invalidVerifier), null);
  assert.equal(await resolveAdminUser("Basic valid-token", invalidVerifier), null);
  assert.equal(await resolveAdminUser(undefined, invalidVerifier), null);
  assert.equal(verificationCalls, 1);
});

test("admin entitlement status has no paid-use cap for any AI feature", () => {
  const status = getAdminEntitlementStatus();
  assert.equal(status.isAdmin, true);
  assert.equal(status.unlimited, true);
  assert.equal(status.subscription.active, true);
  assert.deepEqual(status.paidFeatures, { landscapeAi: true, irrigationAi: true });
  for (const feature of ["chat", "feasibility", "irrigation", "landscape", "plantTreatment", "plantAnalysis"]) {
    assert.equal(status.usage[feature].limit, null);
    assert.equal(status.usage[feature].remaining, null);
  }
});

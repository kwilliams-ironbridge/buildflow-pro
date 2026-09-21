/**
 * The cold install.
 *
 * Every defect that reached a real phone in this project was the same shape:
 * state that survived when it should not have, or a screen a first-time user
 * could not get past. The data-layer tests could not see either one, because
 * they never modelled a brand new install or a full wipe.
 *
 * These do. They run the real storage modules against an in-memory keychain
 * that can be asked what is still inside it, which is the only way to catch
 * "the wipe missed a key" without a device in your hand.
 */
import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";

import {
  getProfile,
  saveProfile,
  clearProfile,
  greetingName,
  hasProfile,
  EMPTY_PROFILE,
} from "../utils/profileStorage.ts";
import {
  isOnboardingComplete,
  completeOnboarding,
  clearAllUserData,
} from "../utils/onboardingStorage.ts";
import {
  deleteAllData,
  createCustomer,
  listCustomers,
  __dropCacheForTests,
  __writeRawForTests,
} from "../utils/api.ts";
import { __keysForTests, __resetForTests } from "./stubs/expo-secure-store.mjs";

/** Puts the device back to factory: nothing in the keychain, nothing on disk. */
async function freshDevice() {
  __resetForTests();
  await __writeRawForTests(JSON.stringify({}));
  __dropCacheForTests();
}

describe("first run", () => {
  beforeEach(freshDevice);

  it("a brand new install has not completed onboarding", async () => {
    assert.equal(await isOnboardingComplete(), false);
  });

  it("a brand new install greets nobody by name", async () => {
    const profile = await getProfile();
    assert.equal(hasProfile(profile), false);
    const greeting = greetingName(profile);
    assert.equal(
      greeting,
      "there",
      `a fresh install greeted the user as "${greeting}". ` +
        "That is how a stranger's name ends up on someone's home screen."
    );
  });

  it("a brand new install has no records of any kind", async () => {
    assert.deepEqual(await listCustomers(), []);
  });

  it("onboarding, once finished, stays finished", async () => {
    await completeOnboarding();
    assert.equal(await isOnboardingComplete(), true);
  });
});

describe("delete everything", () => {
  beforeEach(freshDevice);

  it("leaves nothing at all behind", async () => {
    // Use the app the way a real person would: finish onboarding, save a
    // profile, enter a customer.
    await completeOnboarding();
    await saveProfile({
      ...EMPTY_PROFILE,
      fullName: "Kenyatta Carter-Williams",
      businessName: "Ironbridge",
    });
    await createCustomer({ name: "Ada Fields", phone: "9375550101", email: "ada@example.com", address: "1 Main St" });

    assert.ok(__keysForTests().length > 0, "setup failed: nothing was stored");

    // The exact sequence app/profile.tsx runs on "Delete Everything".
    await deleteAllData();
    await clearAllUserData();
    await clearProfile();

    const survivors = __keysForTests();
    assert.deepEqual(
      survivors,
      [],
      "these keys survived a wipe the dialog calls permanent and " +
        "irreversible: " + survivors.join(", ") +
        ". Every key the app writes has to be cleared here."
    );

    assert.deepEqual(await listCustomers(), [], "records survived the wipe");
    assert.equal(await isOnboardingComplete(), false, "onboarding flag survived the wipe");
    assert.equal(
      greetingName(await getProfile()),
      "there",
      "the profile survived the wipe, so the old initials come back"
    );
  });

  it("puts the app back to a true first run, not a half-empty one", async () => {
    await completeOnboarding();
    await createCustomer({ name: "Temp", phone: "5550000", email: "", address: "" });
    await deleteAllData();
    await clearAllUserData();
    await clearProfile();

    // Cold start after the wipe: reread everything from storage.
    __dropCacheForTests();
    assert.equal(await isOnboardingComplete(), false);
    assert.deepEqual(await listCustomers(), []);
  });
});

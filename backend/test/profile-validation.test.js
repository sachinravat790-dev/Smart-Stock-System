import assert from "node:assert/strict";
import test from "node:test";
import { validateProfileUpdate } from "../src/profile-validation.js";

const validJpeg = `data:image/jpeg;base64,${Buffer.from([
  0xff, 0xd8, 0xff, 0xd9,
]).toString("base64")}`;

test("profile update trims the name and accepts a compressed JPEG or no photo", () => {
  assert.deepEqual(
    validateProfileUpdate({ name: "  Shop Owner ", avatar_data: validJpeg }),
    {
      valid: true,
      profile: { name: "Shop Owner", avatar_data: validJpeg },
    },
  );
  assert.equal(
    validateProfileUpdate({ name: "Shop Staff", avatar_data: null }).valid,
    true,
  );
});

test("profile update rejects invalid names and non-JPEG or oversized photos", () => {
  const oversizedPhoto = `data:image/jpeg;base64,${Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff]),
    Buffer.alloc(70001),
  ]).toString("base64")}`;

  for (const invalid of [
    null,
    {},
    { name: " ", avatar_data: null },
    { name: "x".repeat(121), avatar_data: null },
    { name: "Shop Owner", avatar_data: "data:image/png;base64,AAAA" },
    { name: "Shop Owner", avatar_data: "data:image/jpeg;base64,not-base64" },
    { name: "Shop Owner", avatar_data: oversizedPhoto },
  ]) {
    assert.equal(validateProfileUpdate(invalid).valid, false);
  }
});

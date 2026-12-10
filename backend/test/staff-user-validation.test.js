import assert from "node:assert/strict";
import test from "node:test";
import { validateStaffAccount } from "../src/staff-user-validation.js";

test("staff account validation trims the name and normalizes email", () => {
  assert.deepEqual(
    validateStaffAccount({
      name: "  Shop Staff ",
      email: " STAFF@EXAMPLE.COM ",
      password: "a secure passphrase",
    }),
    {
      valid: true,
      staff: {
        name: "Shop Staff",
        email: "staff@example.com",
        password: "a secure passphrase",
      },
    },
  );
});

test("staff account validation enforces required fields and password bounds", () => {
  const valid = {
    name: "Shop Staff",
    email: "staff@example.com",
    password: "a secure passphrase",
  };

  assert.equal(
    validateStaffAccount({ ...valid, password: "x".repeat(72) }).valid,
    true,
  );

  for (const invalid of [
    null,
    {},
    { ...valid, name: " " },
    { ...valid, name: "x".repeat(121) },
    { ...valid, email: "not-an-email" },
    { ...valid, email: "x".repeat(250) + "@example.com" },
    { ...valid, password: "short" },
    { ...valid, password: "x".repeat(73) },
    { ...valid, password: "😀".repeat(19) },
  ]) {
    assert.equal(validateStaffAccount(invalid).valid, false);
  }
});

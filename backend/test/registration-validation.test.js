import assert from "node:assert/strict";
import test from "node:test";
import { validateOwnerRegistration } from "../src/registration-validation.js";

test("first Owner registration normalizes name and email but preserves password", () => {
  assert.deepEqual(
    validateOwnerRegistration({
      name: "  Shop Owner ",
      email: " OWNER@EXAMPLE.COM ",
      password: "pass word 123",
    }),
    {
      valid: true,
      registration: {
        name: "Shop Owner",
        email: "owner@example.com",
        password: "pass word 123",
      },
    },
  );
});

test("first Owner registration validates required fields and password boundaries", () => {
  const valid = {
    name: "Shop Owner",
    email: "owner@example.com",
    password: "password",
  };

  for (const invalid of [
    null,
    {},
    { ...valid, name: " " },
    { ...valid, name: "x".repeat(121) },
    { ...valid, email: "not-an-email" },
    { ...valid, email: "x".repeat(250) + "@example.com" },
    { ...valid, password: "short" },
    { ...valid, password: "😀".repeat(19) },
  ]) {
    assert.equal(validateOwnerRegistration(invalid).valid, false);
  }
});

import assert from "node:assert/strict";
import test from "node:test";
import { validateOwnerRegistration } from "../src/registration-validation.js";

test("shop registration normalizes names and email but preserves password", () => {
  assert.deepEqual(
    validateOwnerRegistration({
      shop_name: "  Main Street Market ",
      name: "  Shop Owner ",
      email: " OWNER@EXAMPLE.COM ",
      password: "pass word 123",
    }),
    {
      valid: true,
      registration: {
        shop_name: "Main Street Market",
        name: "Shop Owner",
        email: "owner@example.com",
        password: "pass word 123",
      },
    },
  );
});

test("shop registration validates required fields and password boundaries", () => {
  const valid = {
    shop_name: "Main Street Market",
    name: "Shop Owner",
    email: "owner@example.com",
    password: "password",
  };

  for (const invalid of [
    null,
    {},
    { ...valid, shop_name: " " },
    { ...valid, shop_name: "x".repeat(161) },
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

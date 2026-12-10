import assert from "node:assert/strict";
import test from "node:test";
import {
  validateProductAssistantDraft,
  validateProductAssistantText,
} from "../src/product-assistant-validation.js";

test("product assistant text is trimmed and limited", () => {
  assert.deepEqual(validateProductAssistantText({ text: "  tea price 50  " }), {
    valid: true,
    text: "tea price 50",
  });
  assert.equal(validateProductAssistantText({ text: " " }).valid, false);
  assert.equal(validateProductAssistantText({ text: "x".repeat(2001) }).valid, false);
  assert.equal(validateProductAssistantText({ text: ["not text"] }).valid, false);
});

test("product assistant draft accepts explicit values and ignores absent values", () => {
  const result = validateProductAssistantDraft(JSON.stringify({
    product_name: " Tea ",
    purchase_price: 50,
    selling_price: 70,
    current_stock: 2,
    expiry_date: null,
    unrecognized_field: "ignore",
  }));
  assert.deepEqual(result, {
    valid: true,
    product: {
      product_name: "Tea",
      purchase_price: 50,
      selling_price: 70,
      current_stock: 2,
    },
  });
});

test("product assistant draft rejects invalid numeric and date values", () => {
  for (const draft of [
    { purchase_price: -1 },
    { selling_price: 1.001 },
    { current_stock: 1.5 },
    { expiry_date: "2027-02-29" },
    { product_name: "x".repeat(161) },
  ]) {
    assert.equal(validateProductAssistantDraft(JSON.stringify(draft)).valid, false);
  }
});

test("malformed assistant JSON is rejected without exposing its contents", () => {
  const result = validateProductAssistantDraft("provider output with private data");
  assert.equal(result.valid, false);
  assert.equal(result.error, "The AI service returned invalid product details.");
});

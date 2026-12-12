import assert from "node:assert/strict";
import test from "node:test";
import { normalizeVoiceProductName, parseVoiceSaleCommand } from "./voice-sale.js";

test("parses English quantities and removes spoken sale instructions", () => {
  assert.deepEqual(parseVoiceSaleCommand("Please add 2 packets of basmati rice to the cart"), {
    query: "basmati rice",
    quantity: 2,
  });
  assert.deepEqual(parseVoiceSaleCommand("sell twenty eggs"), {
    query: "eggs",
    quantity: 20,
  });
  assert.deepEqual(parseVoiceSaleCommand("add 2 kg rice"), {
    query: "rice",
    quantity: 2,
  });
});

test("parses Hindi and Hinglish quantity phrases", () => {
  assert.deepEqual(parseVoiceSaleCommand("मुझे दो पैकेट चावल दे दो"), {
    query: "चावल",
    quantity: 2,
  });
  assert.deepEqual(parseVoiceSaleCommand("mujhe ३ bottle oil de do"), {
    query: "oil",
    quantity: 3,
  });
});

test("defaults to one and rejects commands without a product", () => {
  assert.deepEqual(parseVoiceSaleCommand("find rice"), { query: "rice", quantity: 1 });
  assert.equal(parseVoiceSaleCommand("please add"), null);
  assert.equal(parseVoiceSaleCommand("sell 0 rice"), null);
  assert.equal(parseVoiceSaleCommand(""), null);
});

test("normalizes exact product names for conservative voice matching", () => {
  assert.equal(normalizeVoiceProductName("  Basmati Rice "), "basmati rice");
});

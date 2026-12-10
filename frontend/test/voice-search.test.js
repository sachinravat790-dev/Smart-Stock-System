import assert from "node:assert/strict";
import test from "node:test";
import {
  buildVoiceLocationAnswer,
  normalizeVoiceProductSearch,
} from "../src/voice-search.js";

test("normalizes English and Hindi product-location questions", () => {
  assert.equal(normalizeVoiceProductSearch("Where is the rice?"), "rice");
  assert.equal(normalizeVoiceProductSearch("मुझे चीनी की लोकेशन बताओ"), "चीनी");
  assert.equal(normalizeVoiceProductSearch("atta kahan rakha hai"), "atta");
});

test("answers with the rack, shelf, and stock from matching product data", () => {
  const answer = buildVoiceLocationAnswer([
    {
      product_name: "Basmati Rice",
      barcode: "123",
      rack_code: "A2",
      shelf_code: "4",
      current_stock: 12,
    },
  ], "basmati rice", "en-IN");

  assert.match(answer, /rack A2, shelf 4/);
  assert.match(answer, /12 in stock/);
});

test("does not invent a location when the product has none", () => {
  const answer = buildVoiceLocationAnswer([
    {
      product_name: "Green Tea",
      barcode: null,
      rack_code: null,
      shelf_code: null,
      current_stock: 8,
    },
  ], "green tea", "hi-IN");

  assert.match(answer, /location दर्ज नहीं है/);
});

test("says when no product matches instead of guessing", () => {
  assert.equal(
    buildVoiceLocationAnswer([], "almond milk", "en-IN"),
    "No product named almond milk was found.",
  );
});

const leadingPhrases = [
  /^(?:please\s+)?(?:tell me|show me|find|search for|locate|where is|where are|what is the location of|give me the location of)\s+/iu,
  /^(?:मुझे|कृपया|बताइए|बताओ|खोजो|ढूंढो|ढूँढो|दिखाओ)\s+/u,
];

const trailingPhrases = [
  /\s+(?:where is it|where is|where are|please|location please|location batao|ki location batao|ka location batao|kahan hai|kahaan hai|kaha hai|kahan rakha hai|kahan rakhi hai|kahan milega|kidhar hai)$/iu,
  /\s+(?:कहाँ है|कहां है|कहाँ रखा है|कहां रखा है|कहाँ रखी है|किधर है|कहां मिलेगा|कहाँ मिलेगा|की लोकेशन बताओ|का लोकेशन बताओ|की जगह बताओ|का पता बताओ)$/u,
];

export function normalizeVoiceProductSearch(transcript) {
  let query = typeof transcript === "string"
    ? transcript.normalize("NFC").trim()
    : "";

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const previous = query;
    for (const phrase of leadingPhrases) query = query.replace(phrase, "");
    for (const phrase of trailingPhrases) query = query.replace(phrase, "");
    query = query
      .replace(/^(?:(?:the|a|an)\s+)+/iu, "")
      .replace(/^[\s,.:;!?।]+|[\s,.:;!?।]+$/gu, "")
      .trim();
    if (query === previous) break;
  }

  return query.slice(0, 160);
}

export function buildVoiceLocationAnswer(products, query, language = "hi-IN") {
  const hindi = language === "hi-IN";
  const matches = Array.isArray(products) ? products : [];
  const normalizedQuery = String(query || "").trim().toLocaleLowerCase("en-IN");
  const exactMatches = matches.filter((product) =>
    [product.product_name, product.barcode]
      .some((value) => String(value || "").trim().toLocaleLowerCase("en-IN") === normalizedQuery),
  );
  const results = exactMatches.length ? exactMatches : matches;

  if (results.length === 0) {
    return hindi
      ? `${query ? `${query} नाम का ` : ""}कोई product नहीं मिला।`
      : `No product${query ? ` named ${query}` : ""} was found.`;
  }

  const describe = (product) => {
    const name = product.product_name;
    const stock = hindi
      ? `स्टॉक ${product.current_stock} है।`
      : `${product.current_stock} in stock.`;
    if (!product.rack_code || !product.shelf_code) {
      return hindi
        ? `${name} मिला, लेकिन उसकी rack और shelf location दर्ज नहीं है। ${stock}`
        : `${name} was found, but its rack and shelf location is not assigned. ${stock}`;
    }

    return hindi
      ? `${name}, rack ${product.rack_code}, shelf ${product.shelf_code} पर है। ${stock}`
      : `${name} is in rack ${product.rack_code}, shelf ${product.shelf_code}. ${stock}`;
  };

  if (results.length === 1) return describe(results[0]);

  const details = results.slice(0, 3).map(describe).join(" ");
  const more = results.length > 3
    ? (hindi ? " और भी मिलते-जुलते products हैं।" : " More matching products are listed.")
    : "";
  const count = hindi
    ? `${results.length} मिलते-जुलते products मिले।`
    : `Found ${results.length} matching products.`;
  return `${count} ${details}${more}`;
}

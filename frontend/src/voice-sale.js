const quantityWords = new Map([
  ["a", 1], ["an", 1], ["one", 1], ["two", 2], ["three", 3], ["four", 4],
  ["five", 5], ["six", 6], ["seven", 7], ["eight", 8], ["nine", 9], ["ten", 10],
  ["eleven", 11], ["twelve", 12], ["thirteen", 13], ["fourteen", 14],
  ["fifteen", 15], ["sixteen", 16], ["seventeen", 17], ["eighteen", 18],
  ["nineteen", 19], ["twenty", 20],
  ["ek", 1], ["do", 2], ["teen", 3], ["char", 4], ["chaar", 4], ["paanch", 5],
  ["panch", 5], ["chhe", 6], ["che", 6], ["saat", 7], ["aath", 8], ["aat", 8],
  ["nau", 9], ["das", 10],
  ["एक", 1], ["दो", 2], ["तीन", 3], ["चार", 4], ["पांच", 5], ["पाँच", 5],
  ["छह", 6], ["छः", 6], ["सात", 7], ["आठ", 8], ["नौ", 9], ["दस", 10],
]);

const quantityAlternation = [...quantityWords.keys()]
  .sort((left, right) => right.length - left.length)
  .join("|");
const unitAlternation = [
  "items?", "pieces?", "pcs?", "packets?", "packs?", "bottles?", "boxes?", "units?",
  "kilos?", "kg", "grams?", "litres?", "liters?", "dozen",
  "पैकेट", "पैक", "बोतल", "डिब्बे", "डिब्बा", "पीस", "किलो", "किलोग्राम", "ग्राम", "लीटर",
].join("|");

function normalizeText(value) {
  return String(value ?? "")
    .normalize("NFKC")
    .replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x0966))
    .replace(/[.,!?;:]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function parseVoiceSaleCommand(transcript) {
  let query = normalizeText(transcript);
  if (!query) return null;

  query = query.replace(
    /^(?:(?:please\s+)?(?:search\s+for|give\s+me|i\s+want|add|sell|find|search|locate)(?=\s|$)\s*|(?:मुझे|मुझको|कृपया|बेचो|बेचिए|जोड़ो|जोड़िए|mujhe|mujhko|mereko|please)(?=\s|$)\s*)+/iu,
    "",
  );

  let quantity = 1;
  const quantityMatch = query.match(
    new RegExp(
      `^(\\d{1,3}|${quantityAlternation})(?:\\s+(?:${unitAlternation})(?:\\s+(?:of|ka|ki|ke|का|की|के))?)?\\s+`,
      "iu",
    ),
  );
  if (quantityMatch) {
    const token = quantityMatch[1].toLocaleLowerCase();
    quantity = Number(token);
    if (!Number.isFinite(quantity)) quantity = quantityWords.get(token);
    if (!quantity) return null;
    query = query.slice(quantityMatch[0].length);
  }

  query = query
    .replace(/^(?:of|for|का|की|के|को)\s+/iu, "")
    .replace(/\s+(?:to\s+the\s+cart|in\s+the\s+cart|to\s+cart|for\s+sale|please|de\s+do|de\s+dena|kar\s+do|bech\s+do|add\s+karo|बेच\s+दो|बेच\s+देना|दे\s+दो|देना|कार्ट\s+में\s+जोड़ो|कार्ट\s+में\s+डालो)$/iu, "")
    .replace(/\s+/g, " ")
    .trim();

  return query ? { query, quantity } : null;
}

export function normalizeVoiceProductName(value) {
  return normalizeText(value).toLocaleLowerCase();
}

import { isValidDate } from "./product-validation.js";

const MAX_PRODUCT_TEXT_LENGTH = 2000;

export function validateProductAssistantText(value) {
  const text = value && typeof value === "object" && !Array.isArray(value)
    ? value.text
    : undefined;

  if (typeof text !== "string" || !text.trim()) {
    return invalid("Provide recognized speech or label text to identify product details.");
  }
  if (text.trim().length > MAX_PRODUCT_TEXT_LENGTH) {
    return invalid(`Product text must be ${MAX_PRODUCT_TEXT_LENGTH} characters or fewer.`);
  }

  return { valid: true, text: text.trim() };
}

export function validateProductAssistantDraft(value) {
  let draft;
  try {
    draft = JSON.parse(value);
  } catch {
    return invalid("The AI service returned invalid product details.");
  }
  if (!draft || typeof draft !== "object" || Array.isArray(draft)) {
    return invalid("The AI service returned invalid product details.");
  }

  const fields = {
    product_name: (item) => validText(item, 160, true),
    barcode: (item) => validText(item, 128),
    category: (item) => validText(item, 100),
    brand: (item) => validText(item, 100),
    purchase_price: validMoney,
    selling_price: validMoney,
    current_stock: validStock,
    minimum_stock: validStock,
    expiry_date: (item) => typeof item === "string" && isValidDate(item),
  };
  const product = {};

  for (const [field, validate] of Object.entries(fields)) {
    const item = draft[field];
    if (item === undefined || item === null || item === "") continue;
    if (!validate(item)) {
      return invalid("The AI service returned invalid product details.");
    }
    product[field] = field === "product_name" || field === "barcode" ||
      field === "category" || field === "brand"
      ? item.trim()
      : item;
  }

  return { valid: true, product };
}

function validText(value, maximum, required = false) {
  return typeof value === "string" &&
    value.trim().length <= maximum &&
    (!required || value.trim().length > 0) &&
    !/[\u0000-\u001f\u007f]/.test(value);
}

function validMoney(value) {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= 0 &&
    value <= 9999999999.99 &&
    Math.abs(Math.round(value * 100) - value * 100) <= 1e-8;
}

function validStock(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function invalid(error) {
  return { valid: false, error };
}

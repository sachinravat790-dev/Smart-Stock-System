export function validateOwnerRegistration(value) {
  const { shop_name, name, email, password } =
    value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};

  if (
    typeof shop_name !== "string" ||
    shop_name.trim().length < 1 ||
    shop_name.trim().length > 160 ||
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 120 ||
    typeof email !== "string" ||
    email.length > 254 ||
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    return invalid(
      "Shop name, Owner name, email and password are required. Password must be 8-72 characters.",
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return invalid("Enter a valid email address.");
  }

  return {
    valid: true,
    registration: {
      shop_name: shop_name.trim(),
      name: name.trim(),
      email: normalizedEmail,
      password,
    },
  };
}

function invalid(error) {
  return { valid: false, error };
}

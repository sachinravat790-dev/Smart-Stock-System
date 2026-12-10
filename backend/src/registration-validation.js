export function validateOwnerRegistration(value) {
  const { name, email, password } =
    value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};

  if (
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 120 ||
    typeof email !== "string" ||
    email.length > 254 ||
    typeof password !== "string" ||
    password.length < 8 ||
    Buffer.byteLength(password) > 72
  ) {
    return invalid("Name, email and password are required. Password must be 8-72 characters.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return invalid("Enter a valid email address.");
  }

  return {
    valid: true,
    registration: {
      name: name.trim(),
      email: normalizedEmail,
      password,
    },
  };
}

function invalid(error) {
  return { valid: false, error };
}

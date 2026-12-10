export function validateStaffAccount(value) {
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
    password.length < 12 ||
    Buffer.byteLength(password) > 72
  ) {
    return invalid(
      "Name and email are required. The password must be 12-72 characters.",
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return invalid("Enter a valid email address.");
  }

  return {
    valid: true,
    staff: {
      name: name.trim(),
      email: normalizedEmail,
      password,
    },
  };
}

function invalid(error) {
  return { valid: false, error };
}

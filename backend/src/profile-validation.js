const avatarPrefix = "data:image/jpeg;base64,";
const maximumAvatarLength = 95000;
const maximumAvatarBytes = 70000;

export function validateProfileUpdate(value) {
  const { name, avatar_data: avatarData } =
    value && typeof value === "object" && !Array.isArray(value)
      ? value
      : {};

  if (
    typeof name !== "string" ||
    name.trim().length < 1 ||
    name.trim().length > 120 ||
    (avatarData !== null && typeof avatarData !== "string")
  ) {
    return invalid("Enter a name and a valid profile photo.");
  }

  if (typeof avatarData === "string" && !isValidAvatarData(avatarData)) {
    return invalid("Choose a JPEG profile photo smaller than 70 KB.");
  }

  return {
    valid: true,
    profile: {
      name: name.trim(),
      avatar_data: avatarData,
    },
  };
}

function isValidAvatarData(value) {
  if (
    value.length > maximumAvatarLength ||
    !value.startsWith(avatarPrefix)
  ) {
    return false;
  }

  const base64 = value.slice(avatarPrefix.length);
  if (!base64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
    return false;
  }

  const bytes = Buffer.from(base64, "base64");
  return (
    bytes.length <= maximumAvatarBytes &&
    bytes.toString("base64") === base64 &&
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  );
}

function invalid(error) {
  return { valid: false, error };
}

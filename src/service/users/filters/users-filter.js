const BLOCKED_WORDS = [
  "admin",
  "administrator",
  "moderator",
  "anjing",
  "babi",
  "bangsat",
  "kontol",
  "memek",
  "ngentot",
  "fuck",
  "shit",
  "bitch",
  "asshole",
];

// Normalisasi leetspeak sederhana (mis. 4->a, 1->i, 0->o, 3->e, 5->s)
const normalize = (str) =>
  str
    .toLowerCase()
    .replace(/4|@/g, "a")
    .replace(/1|!/g, "i")
    .replace(/0/g, "o")
    .replace(/3/g, "e")
    .replace(/5|\$/g, "s")
    .replace(/[^a-z0-9_]/g, "");

export const validateNickname = (nickname) => {
  if (typeof nickname !== "string") {
    return { valid: false, error: "invalid_nickname_format" };
  }

  const trimmed = nickname.trim();

  if (trimmed.length < 3 || trimmed.length > 16) {
    return { valid: false, error: "invalid_nickname_length" };
  }

  if (!/^[a-zA-Z0-9_ ]+$/.test(trimmed)) {
    return { valid: false, error: "invalid_nickname_format" };
  }

  const normalized = normalize(trimmed);
  const containsBlocked = BLOCKED_WORDS.some((word) =>
    normalized.includes(word)
  );
  if (containsBlocked) {
    return { valid: false, error: "nickname_not_allowed" };
  }

  return { valid: true, value: trimmed };
};
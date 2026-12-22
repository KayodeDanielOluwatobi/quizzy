// Arena @handle rules, shared by the claim sheet and /api/arena/room.
export const HANDLE_MIN = 3;
export const HANDLE_MAX = 24;

const PICTO = "\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})?";
const EMOJI_SOURCE = `\\p{Regional_Indicator}{2}|${PICTO}(?:\\u200D${PICTO})*`;
// One token is one visible character, so a family emoji counts as 1.
const TOKEN = new RegExp(`${EMOJI_SOURCE}|[\\s\\S]`, "gu");
const EMOJI_ONLY = new RegExp(`^(?:${EMOJI_SOURCE})$`, "u");

const RESERVED = new Set([
  "admin", "sability", "bot", "sabilitybot", "moderator",
  "mod", "support", "system", "quizzy",
]);

const tokens = (value: string): string[] => value.match(TOKEN) ?? [];

const isAllowed = (t: string) =>
  /^[a-z0-9_]$/.test(t) || (EMOJI_ONLY.test(t) && t.codePointAt(0)! >= 0x2000);

export const normalizeHandle = (raw: string) =>
  raw.normalize("NFC").trim().replace(/^@+/, "").toLowerCase();

export const handleLength = (value: string) => tokens(value).length;

/** Strips unsupported characters while the user types. */
export const sanitizeHandle = (raw: string) =>
  tokens(normalizeHandle(raw)).filter(isAllowed).slice(0, HANDLE_MAX).join("");

/** Returns a user-facing problem, or null when the handle is valid. */
export function validateHandle(handle: string): string | null {
  const parts = tokens(handle);
  if (!parts.every(isAllowed)) return "Use letters, numbers, underscores or emojis only.";
  if (parts.length < HANDLE_MIN) return `Add ${HANDLE_MIN - parts.length} more to reach ${HANDLE_MIN}.`;
  if (parts.length > HANDLE_MAX) return `Keep it to ${HANDLE_MAX} characters or fewer.`;
  if ((handle.match(/[a-z0-9]/g) ?? []).length < 2) return "Include at least 2 letters or numbers.";
  // "admin🔥" and "ad_min" are still reserved.
  const bare = handle.replace(/[^a-z0-9]/g, "");
  if (RESERVED.has(bare)) return "That handle is reserved. Pick another one.";
  return null;
}

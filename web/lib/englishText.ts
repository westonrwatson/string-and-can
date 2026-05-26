/** Client-side English-only display filter (mirrors server/text/english.py). */

const CYRILLIC = /[\u0400-\u04FF\u0500-\u052F]+/g;
const ENGLISH_TOKEN = /[A-Za-z][A-Za-z0-9''-]*|[0-9]+(?:\.[0-9]+)?/g;

export function extractEnglishWords(text: string): string {
  if (!text.trim()) return "";
  const withoutCyrillic = text.replace(CYRILLIC, " ");
  const tokens = withoutCyrillic.match(ENGLISH_TOKEN);
  return tokens ? tokens.join(" ").trim() : "";
}

/** Strip non-English scripts from strings the server already translated. */
export function toEnglishDisplay(text: string): string {
  return extractEnglishWords(text.trim());
}

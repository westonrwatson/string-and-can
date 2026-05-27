/** Clean Groq English output for display (drop stray Cyrillic, keep punctuation). */

const CYRILLIC = /[\u0400-\u04FF\u0500-\u052F]+/g;

export function toEnglishDisplay(text: string): string {
  const raw = text.trim();
  if (!raw) return "";
  return raw.replace(CYRILLIC, " ").replace(/\s+/g, " ").trim();
}

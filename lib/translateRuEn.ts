export class TranslateRateLimitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TranslateRateLimitError";
  }
}

/** Translate Russian transcript text to English via server route (Groq). */
export async function translateRuEn(textRu: string): Promise<string> {
  const ru = textRu.trim();
  if (!ru) return "";

  const res = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: ru }),
  });

  const data = (await res.json()) as { textEn?: string; error?: string };
  if (!res.ok) {
    const message = data.error ?? "Translation request failed.";
    if (res.status === 429 || /rate_limit/i.test(message)) {
      throw new TranslateRateLimitError(message);
    }
    throw new Error(message);
  }

  return (data.textEn ?? "").trim();
}

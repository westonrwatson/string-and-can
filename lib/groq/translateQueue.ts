/** Serializes Groq translate calls to stay under free-tier RPM limits. */

const MIN_INTERVAL_MS = 2_100;
const MAX_CACHE = 64;

const cache = new Map<string, string>();
let lastRequestAt = 0;
let queue: Promise<unknown> = Promise.resolve();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(detail: string): number {
  const sec = detail.match(/try again in (\d+)s/i);
  if (sec) return Number(sec[1]) * 1000 + 250;
  return 2_500;
}

function rememberTranslation(textRu: string, textEn: string): void {
  if (cache.size >= MAX_CACHE) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(textRu, textEn);
}

async function callGroq(
  apiKey: string,
  model: string,
  textRu: string
): Promise<string> {
  const completion = await fetch(
    "https://api.groq.com/openai/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.1,
        max_tokens: 512,
        messages: [
          {
            role: "system",
            content:
              "You translate Russian to natural English. Output only the English translation with normal punctuation (periods, commas, question marks). No quotes or explanation. If the input is already English, return it unchanged.",
          },
          { role: "user", content: textRu },
        ],
      }),
    }
  );

  const detail = await completion.text();

  if (completion.status === 429) {
    const err = new Error(detail) as Error & { rateLimited?: boolean };
    err.rateLimited = true;
    throw err;
  }

  if (!completion.ok) {
    throw new Error(detail || `Groq HTTP ${completion.status}`);
  }

  const data = JSON.parse(detail) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return (data.choices?.[0]?.message?.content ?? "").trim();
}

export function isGroqRateLimitError(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  const e = err as Error & { rateLimited?: boolean };
  return (
    e.rateLimited === true ||
    /rate_limit_exceeded/i.test(e.message) ||
    /rate limit reached/i.test(e.message)
  );
}

export function translateViaGroq(
  apiKey: string,
  model: string,
  textRu: string
): Promise<string> {
  const cached = cache.get(textRu);
  if (cached !== undefined) return Promise.resolve(cached);

  const run = async (): Promise<string> => {
    const wait = lastRequestAt + MIN_INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);

    for (let attempt = 0; attempt < 6; attempt++) {
      try {
        const textEn = await callGroq(apiKey, model, textRu);
        lastRequestAt = Date.now();
        rememberTranslation(textRu, textEn);
        return textEn;
      } catch (err) {
        if (!isGroqRateLimitError(err) || attempt === 5) throw err;
        const detail = err instanceof Error ? err.message : "";
        await sleep(parseRetryAfterMs(detail));
      }
    }

    throw new Error("Translation rate limit exceeded after retries.");
  };

  const task = queue.then(run, run);
  queue = task.catch(() => undefined);
  return task;
}

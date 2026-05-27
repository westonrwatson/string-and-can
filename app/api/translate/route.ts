import { NextResponse } from "next/server";
import {
  isGroqRateLimitError,
  translateViaGroq,
} from "@/lib/groq/translateQueue";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "GROQ_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  let textRu = "";
  try {
    const body = (await request.json()) as { text?: string };
    textRu = (body.text ?? "").trim();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!textRu) {
    return NextResponse.json({ textEn: "" });
  }

  const model = process.env.GROQ_TRANSLATE_MODEL ?? "llama-3.1-8b-instant";

  try {
    const textEn = await translateViaGroq(apiKey, model, textRu);
    return NextResponse.json({ textEn });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Translation request failed.";
    const status = isGroqRateLimitError(err) ? 429 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}

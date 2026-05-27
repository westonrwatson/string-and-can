import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    deepgram: Boolean(process.env.DEEPGRAM_API_KEY),
    groq: Boolean(process.env.GROQ_API_KEY),
  });
}

import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** Short-lived token so the browser can open a Deepgram live socket without exposing the API key. */
export async function GET() {
  const apiKey = process.env.DEEPGRAM_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "DEEPGRAM_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  const grant = await fetch("https://api.deepgram.com/v1/auth/grant", {
    method: "POST",
    headers: {
      Authorization: `Token ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ttl_seconds: 300 }),
  });

  if (!grant.ok) {
    const detail = await grant.text();
    return NextResponse.json(
      { error: `Deepgram auth failed: ${detail}` },
      { status: 502 }
    );
  }

  const data = (await grant.json()) as { access_token?: string };
  if (!data.access_token) {
    return NextResponse.json(
      { error: "Deepgram did not return an access token." },
      { status: 502 }
    );
  }

  return NextResponse.json({
    token: data.access_token,
    /** Grant returns a JWT — browser must use Sec-WebSocket-Protocol: bearer, <jwt> */
    scheme: "bearer" as const,
  });
}

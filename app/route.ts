import { connection } from "next/server";
import { NextResponse } from "next/server";

export async function GET() {
  // Opt out of build-time prerendering so FALLBACK_URL is read per request.
  await connection();
  const target = process.env.FALLBACK_URL || "https://ciprianionita.net";
  return NextResponse.redirect(target, {
    status: 307,
    headers: { "Cache-Control": "private, no-store" },
  });
}

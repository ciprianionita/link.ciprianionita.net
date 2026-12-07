import { after, type NextRequest, NextResponse } from "next/server";
import { recordClickFromHeaders, resolveRedirect } from "@/lib/redirect";
import { getRedis } from "@/lib/redis";

const NOT_FOUND_HTML = `<!doctype html>
<html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Linkul nu există</title>
<style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#222}
main{text-align:center;padding:1rem}h1{font-size:1.5rem;margin:0 0 .5rem}p{margin:0;color:#666}</style></head>
<body><main><h1>Linkul nu există</h1><p>This link does not exist.</p></main></body></html>`;

export async function GET(req: NextRequest, ctx: RouteContext<"/[slug]">) {
  const { slug: raw } = await ctx.params;
  const redis = getRedis;
  const result = await resolveRedirect(redis(), raw);

  if (result.type === "not-found") {
    return new Response(NOT_FOUND_HTML, {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "private, no-store" },
    });
  }

  const { slug, url } = result;
  const headers = req.headers;
  after(() => recordClickFromHeaders(redis(), slug, headers));
  return NextResponse.redirect(url, {
    status: 307,
    headers: { "Cache-Control": "private, no-store" },
  });
}

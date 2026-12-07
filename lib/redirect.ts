import { getLinkUrl } from "@/lib/links";
import type { RedisClient } from "@/lib/redis";
import { validateSlug } from "@/lib/slug";
import { recordClick } from "@/lib/stats";

export type RedirectResult =
  | { type: "redirect"; url: string; slug: string }
  | { type: "not-found" };

const BOT_RE =
  /bot|crawler|spider|preview|facebookexternalhit|slackbot|telegrambot|linkedinbot|whatsapp|discordbot|twitterbot/i;

/** Link-preview / crawler user agents: redirected, but not counted in stats. */
export function isBot(userAgent: string | null | undefined): boolean {
  return !!userAgent && BOT_RE.test(userAgent);
}

/** Invalid or reserved slugs short-circuit to not-found without touching Redis. */
export async function resolveRedirect(r: RedisClient, rawSlug: string): Promise<RedirectResult> {
  const v = validateSlug(rawSlug);
  if (!v.ok) return { type: "not-found" };
  const url = await getLinkUrl(r, v.slug);
  return url ? { type: "redirect", url, slug: v.slug } : { type: "not-found" };
}

/** Records a click from request headers; returns false (no-op) for bots. */
export async function recordClickFromHeaders(
  r: RedisClient,
  slug: string,
  headers: Headers,
  now: Date = new Date(),
): Promise<boolean> {
  if (isBot(headers.get("user-agent"))) return false;
  await recordClick(r, slug, {
    country: headers.get("x-vercel-ip-country"),
    referrer: headers.get("referer"),
    now,
  });
  return true;
}

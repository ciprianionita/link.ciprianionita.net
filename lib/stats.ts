import type { RedisClient } from "@/lib/redis";
import { getShortDomain } from "@/lib/url";

export interface ClickInput {
  country?: string | null;
  referrer?: string | null;
  now: Date;
}

export interface Stats {
  total: number;
  byDay: { date: string; count: number }[];
  countries: [string, number][];
  referrers: [string, number][];
}

const TOP_N = 10;
const DAY_MS = 86_400_000;

const utcDay = (d: Date) => d.toISOString().slice(0, 10);

function referrerHost(referrer: string | null | undefined): string {
  if (!referrer) return "direct";
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    return !host || host === getShortDomain().toLowerCase() ? "direct" : host;
  } catch {
    return "direct";
  }
}

export async function recordClick(r: RedisClient, slug: string, click: ClickInput): Promise<void> {
  const country = click.country?.trim().toUpperCase() || "XX";
  await Promise.all([
    r.incr(`clicks:${slug}`),
    r.hincrby(`stats:${slug}:day`, utcDay(click.now), 1),
    r.hincrby(`stats:${slug}:country`, country, 1),
    r.hincrby(`stats:${slug}:ref`, referrerHost(click.referrer), 1),
  ]);
}

/** Hash of name → count, sorted by count desc (ties by name), first `n`. */
export function top(hash: Record<string, unknown> | null, n = TOP_N): [string, number][] {
  return Object.entries(hash ?? {})
    .map(([k, v]): [string, number] => [k, Number(v)])
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, n);
}

export async function getStats(
  r: RedisClient,
  slug: string,
  days = 30,
  now: Date = new Date(),
): Promise<Stats> {
  const [total, day, country, ref] = await Promise.all([
    r.get(`clicks:${slug}`),
    r.hgetall(`stats:${slug}:day`),
    r.hgetall(`stats:${slug}:country`),
    r.hgetall(`stats:${slug}:ref`),
  ]);
  const byDay = Array.from({ length: days }, (_, i) => {
    const date = utcDay(new Date(now.getTime() - (days - 1 - i) * DAY_MS));
    return { date, count: Number(day?.[date] ?? 0) };
  });
  return { total: Number(total ?? 0), byDay, countries: top(country), referrers: top(ref) };
}

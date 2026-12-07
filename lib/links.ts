import type { RedisClient } from "@/lib/redis";
import { generateSlug, validateSlug } from "@/lib/slug";
import { top } from "@/lib/stats";
import { validateTargetUrl } from "@/lib/url";

export interface Link {
  slug: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  clicks: number;
}

/** Row in the admin list: a link plus its top countries ([code, clicks], desc). */
export interface LinkListItem extends Link {
  countries: [string, number][];
}

const LIST_TOP_COUNTRIES = 3;

export type CreateResult = { ok: true; link: Link } | { ok: false; error: string };
export type UpdateResult = { ok: true } | { ok: false; error: string };

const MAX_GENERATE_ATTEMPTS = 5;

const linkKey = (slug: string) => `link:${slug}`;
const LINKS_INDEX = "links";

export async function createLink(
  r: RedisClient,
  input: { slug?: string; url: string; now?: Date },
): Promise<CreateResult> {
  const target = validateTargetUrl(input.url);
  if (!target.ok) return target;

  const custom = input.slug?.trim() ? validateSlug(input.slug) : null;
  if (custom && !custom.ok) return custom;

  const now = input.now ?? new Date();
  const iso = now.toISOString();
  const attempts = custom ? 1 : MAX_GENERATE_ATTEMPTS;

  for (let i = 0; i < attempts; i++) {
    const slug = custom ? custom.slug : generateSlug();
    // HSETNX is the atomic "claim": only one creator can set the url field.
    if ((await r.hsetnx(linkKey(slug), "url", target.url)) !== 1) continue;
    await r.hset(linkKey(slug), { createdAt: iso, updatedAt: iso });
    await r.zadd(LINKS_INDEX, { score: now.getTime(), member: slug });
    return { ok: true, link: { slug, url: target.url, createdAt: iso, updatedAt: iso, clicks: 0 } };
  }
  return {
    ok: false,
    error: custom ? "Slug-ul există deja." : "Nu am putut genera un slug unic. Încearcă din nou.",
  };
}

export async function getLinkUrl(r: RedisClient, slug: string): Promise<string | null> {
  const url = await r.hget(linkKey(slug), "url");
  return typeof url === "string" ? url : null;
}

export async function listLinks(
  r: RedisClient,
  { offset, limit }: { offset: number; limit: number },
): Promise<LinkListItem[]> {
  const members = await r.zrange(LINKS_INDEX, offset, offset + limit - 1, { rev: true });
  const links = await Promise.all(
    members.map(async (m) => {
      const slug = String(m); // numeric slugs may be deserialized as numbers
      const [h, clicks, countries] = await Promise.all([
        r.hgetall(linkKey(slug)),
        r.get(`clicks:${slug}`),
        r.hgetall(`stats:${slug}:country`),
      ]);
      if (!h) return null;
      return {
        slug,
        url: String(h.url),
        createdAt: String(h.createdAt),
        updatedAt: String(h.updatedAt),
        clicks: Number(clicks ?? 0),
        countries: top(countries, LIST_TOP_COUNTRIES),
      };
    }),
  );
  return links.filter((l): l is LinkListItem => l !== null);
}

export async function updateLinkUrl(
  r: RedisClient,
  slug: string,
  url: string,
  now: Date = new Date(),
): Promise<UpdateResult> {
  const target = validateTargetUrl(url);
  if (!target.ok) return target;
  if ((await r.exists(linkKey(slug))) === 0) return { ok: false, error: "Linkul nu există." };
  await r.hset(linkKey(slug), { url: target.url, updatedAt: now.toISOString() });
  return { ok: true };
}

export async function deleteLink(r: RedisClient, slug: string): Promise<void> {
  await Promise.all([
    r.del(
      linkKey(slug),
      `clicks:${slug}`,
      `stats:${slug}:day`,
      `stats:${slug}:country`,
      `stats:${slug}:ref`,
    ),
    r.zrem(LINKS_INDEX, slug),
  ]);
}

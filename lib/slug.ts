import { customAlphabet } from "nanoid";

export const RESERVED_SLUGS = [
  "admin", "api", "login", "_next", "favicon.ico", "robots.txt", "sitemap.xml",
] as const;

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/;
// fără 0/o/1/l ca să fie ușor de citit/dictat
const nano = customAlphabet("23456789abcdefghijkmnpqrstuvwxyz", 6);

export type SlugResult = { ok: true; slug: string } | { ok: false; error: string };

export function validateSlug(input: string): SlugResult {
  const slug = input.trim().toLowerCase();
  if (!slug) return { ok: false, error: "Slug-ul e gol." };
  if (!SLUG_RE.test(slug))
    return { ok: false, error: "Doar a-z, 0-9 și cratimă (max 64), fără cratimă la capete." };
  if ((RESERVED_SLUGS as readonly string[]).includes(slug))
    return { ok: false, error: "Slug rezervat." };
  return { ok: true, slug };
}

export function generateSlug(): string {
  return nano();
}

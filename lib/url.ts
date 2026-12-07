const DEFAULT_SHORT_DOMAIN = "link.ciprianionita.net";
const MAX_LEN = 2048;

export function getShortDomain(): string {
  return process.env.NEXT_PUBLIC_SHORT_DOMAIN || DEFAULT_SHORT_DOMAIN;
}

export type UrlResult = { ok: true; url: string } | { ok: false; error: string };

export function validateTargetUrl(input: string): UrlResult {
  let raw = input.trim();
  if (!raw) return { ok: false, error: "URL-ul e gol." };
  if (!/^[a-z][a-z0-9+.-]*:/i.test(raw)) raw = `https://${raw}`;
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return { ok: false, error: "URL invalid." };
  }
  if (u.protocol !== "https:" && u.protocol !== "http:")
    return { ok: false, error: "Doar http/https." };
  if (!u.hostname.includes(".")) return { ok: false, error: "URL invalid." };
  if (u.hostname === getShortDomain().toLowerCase())
    return { ok: false, error: "Nu poți scurta un link propriu." };
  const url = u.toString();
  if (url.length > MAX_LEN) return { ok: false, error: "URL prea lung." };
  return { ok: true, url };
}

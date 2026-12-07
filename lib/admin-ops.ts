import { z } from "zod";
import type { RedisClient } from "@/lib/redis";
import { createLink, deleteLink, updateLinkUrl } from "@/lib/links";
import { getShortDomain } from "@/lib/url";

/** State returned to the UI by admin Server Actions. */
export interface ActionState {
  ok: boolean;
  error?: string;
  shortUrl?: string;
  slug?: string;
}

const urlField = z.string().max(2048, "URL prea lung.");
const slugField = z.string().max(64, "Slug prea lung.");

const createSchema = z.object({ url: urlField, slug: slugField.optional() });
const updateSchema = z.object({ slug: slugField.min(1), url: urlField });
const deleteSchema = z.object({ slug: slugField.min(1) });

const INVALID: ActionState = { ok: false, error: "Date invalide." };

/** FormData.get returns string | File | null; keep only strings. */
function fields(form: FormData, names: string[]): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  for (const n of names) {
    const v = form.get(n);
    out[n] = typeof v === "string" ? v : undefined;
  }
  return out;
}

export function shortUrlFor(slug: string): string {
  return `https://${getShortDomain()}/${slug}`;
}

export async function createLinkOp(r: RedisClient, form: FormData): Promise<ActionState> {
  const parsed = createSchema.safeParse(fields(form, ["url", "slug"]));
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? INVALID.error };
  const res = await createLink(r, parsed.data);
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, slug: res.link.slug, shortUrl: shortUrlFor(res.link.slug) };
}

export async function updateLinkOp(r: RedisClient, form: FormData): Promise<ActionState> {
  const parsed = updateSchema.safeParse(fields(form, ["slug", "url"]));
  if (!parsed.success) return INVALID;
  const res = await updateLinkUrl(r, parsed.data.slug, parsed.data.url);
  if (!res.ok) return { ok: false, error: res.error };
  return { ok: true, slug: parsed.data.slug, shortUrl: shortUrlFor(parsed.data.slug) };
}

export async function deleteLinkOp(r: RedisClient, form: FormData): Promise<ActionState> {
  const parsed = deleteSchema.safeParse(fields(form, ["slug"]));
  if (!parsed.success) return INVALID;
  await deleteLink(r, parsed.data.slug);
  return { ok: true, slug: parsed.data.slug };
}

import { beforeEach, describe, expect, it, vi } from "vitest";
import { FakeRedis } from "./helpers/fake-redis";
import { isBot, recordClickFromHeaders, resolveRedirect } from "@/lib/redirect";
import { getStats } from "@/lib/stats";

let r: FakeRedis;
beforeEach(async () => {
  r = new FakeRedis();
  await r.hset("link:cv", { url: "https://example.com/cv", createdAt: "1" });
});

describe("isBot", () => {
  it.each([
    "Googlebot/2.1",
    "Mozilla/5.0 (compatible; bingbot)",
    "Slackbot-LinkExpanding 1.0",
    "TelegramBot (like TwitterBot)",
    "facebookexternalhit/1.1",
    "LinkedInBot/1.0",
    "WhatsApp/2.23",
    "Mozilla/5.0 (compatible; Discordbot/2.0)",
    "Twitterbot/1.0",
    "SomeSpider",
    "Apple Link Preview",
    "Crawler-X",
  ])("detectează %s", (ua) => expect(isBot(ua)).toBe(true));

  it("nu marchează browsere normale", () => {
    expect(isBot("Mozilla/5.0 (X11; Linux x86_64) Chrome/120 Safari/537.36")).toBe(false);
    expect(isBot("")).toBe(false);
    expect(isBot(null)).toBe(false);
  });
});

describe("resolveRedirect", () => {
  it("returnează url pentru slug existent (normalizat)", async () => {
    expect(await resolveRedirect(r, "CV")).toEqual({
      type: "redirect",
      url: "https://example.com/cv",
      slug: "cv",
    });
  });

  it("not-found pentru slug inexistent", async () => {
    expect(await resolveRedirect(r, "nope")).toEqual({ type: "not-found" });
  });

  it.each(["admin", "api", "robots.txt", "_next", "a b", "", "-x", "x".repeat(70)])(
    "rezervat/invalid %j → not-found fără Redis",
    async (slug) => {
      const spy = vi.spyOn(r, "hgetall");
      const spy2 = vi.spyOn(r, "hget");
      const spy3 = vi.spyOn(r, "get");
      expect(await resolveRedirect(r, slug)).toEqual({ type: "not-found" });
      expect(spy).not.toHaveBeenCalled();
      expect(spy2).not.toHaveBeenCalled();
      expect(spy3).not.toHaveBeenCalled();
    },
  );
});

describe("recordClickFromHeaders", () => {
  const NOW = new Date("2026-03-10T12:00:00Z");

  it("înregistrează țara și referrer-ul din headere", async () => {
    const h = new Headers({
      "x-vercel-ip-country": "ro",
      referer: "https://t.co/abc",
      "user-agent": "Mozilla/5.0 Chrome",
    });
    expect(await recordClickFromHeaders(r, "cv", h, NOW)).toBe(true);
    const s = await getStats(r, "cv", 1, NOW);
    expect(s.total).toBe(1);
    expect(s.countries).toEqual([["RO", 1]]);
    expect(s.referrers).toEqual([["t.co", 1]]);
  });

  it("fără headere → XX / direct", async () => {
    await recordClickFromHeaders(r, "cv", new Headers(), NOW);
    const s = await getStats(r, "cv", 1, NOW);
    expect(s.countries).toEqual([["XX", 1]]);
    expect(s.referrers).toEqual([["direct", 1]]);
  });

  it("nu numără boții", async () => {
    const h = new Headers({ "user-agent": "TelegramBot (like TwitterBot)" });
    expect(await recordClickFromHeaders(r, "cv", h, NOW)).toBe(false);
    expect((await getStats(r, "cv", 1, NOW)).total).toBe(0);
  });
});

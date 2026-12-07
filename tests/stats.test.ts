import { beforeEach, describe, expect, it } from "vitest";
import { FakeRedis } from "./helpers/fake-redis";
import { getStats, recordClick } from "@/lib/stats";

const NOW = new Date("2026-03-10T12:00:00Z");
let r: FakeRedis;
beforeEach(() => {
  r = new FakeRedis();
});

describe("recordClick + getStats", () => {
  it("agregă total, zile, țări și referreri", async () => {
    await recordClick(r, "cv", { country: "RO", referrer: "https://t.co/abc", now: NOW });
    await recordClick(r, "cv", { country: "RO", referrer: "https://t.co/def", now: NOW });
    await recordClick(r, "cv", {
      country: "US",
      referrer: "https://www.google.com/",
      now: new Date("2026-03-09T23:59:59Z"),
    });
    const s = await getStats(r, "cv", 30, NOW);
    expect(s.total).toBe(3);
    expect(s.countries).toEqual([["RO", 2], ["US", 1]]);
    expect(s.referrers).toEqual([["t.co", 2], ["www.google.com", 1]]);
    expect(s.byDay.at(-1)).toEqual({ date: "2026-03-10", count: 2 });
    expect(s.byDay.at(-2)).toEqual({ date: "2026-03-09", count: 1 });
  });

  it("normalizează referrer: gol/invalid/propriul domeniu → direct", async () => {
    for (const referrer of [null, "", "not a url", "https://link.ciprianionita.net/admin"])
      await recordClick(r, "cv", { country: "RO", referrer, now: NOW });
    expect((await getStats(r, "cv", 30, NOW)).referrers).toEqual([["direct", 4]]);
  });

  it("țară lipsă → XX", async () => {
    await recordClick(r, "cv", { country: null, referrer: null, now: NOW });
    await recordClick(r, "cv", { country: "", referrer: null, now: NOW });
    expect((await getStats(r, "cv", 30, NOW)).countries).toEqual([["XX", 2]]);
  });

  it("completează cu 0 zilele fără click-uri (UTC, crescător)", async () => {
    await recordClick(r, "cv", { country: "RO", referrer: null, now: new Date("2026-03-08T01:00:00Z") });
    const { byDay } = await getStats(r, "cv", 5, NOW);
    expect(byDay).toEqual([
      { date: "2026-03-06", count: 0 },
      { date: "2026-03-07", count: 0 },
      { date: "2026-03-08", count: 1 },
      { date: "2026-03-09", count: 0 },
      { date: "2026-03-10", count: 0 },
    ]);
  });

  it("limitează țările și referrerii la top 10, sortat descrescător", async () => {
    for (let i = 0; i < 12; i++)
      for (let j = 0; j <= i; j++)
        await recordClick(r, "cv", { country: `C${i}`, referrer: `https://h${i}.com`, now: NOW });
    const s = await getStats(r, "cv", 30, NOW);
    expect(s.countries).toHaveLength(10);
    expect(s.countries[0]).toEqual(["C11", 12]);
    expect(s.referrers[9]).toEqual(["h2.com", 3]);
  });

  it("slug fără click-uri → zerouri", async () => {
    const s = await getStats(r, "nope", 3, NOW);
    expect(s).toMatchObject({ total: 0, countries: [], referrers: [] });
    expect(s.byDay).toHaveLength(3);
  });
});

import { beforeEach, describe, expect, it } from "vitest";
import { FakeRedis } from "./helpers/fake-redis";
import { createLink, deleteLink, getLinkUrl, listLinks, updateLinkUrl } from "@/lib/links";

let r: FakeRedis;
beforeEach(() => {
  r = new FakeRedis();
});

describe("createLink", () => {
  it("creează cu slug custom", async () => {
    const res = await createLink(r, { slug: "CV", url: "example.com/cv" });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.link).toMatchObject({ slug: "cv", url: "https://example.com/cv", clicks: 0 });
    expect(await getLinkUrl(r, "cv")).toBe("https://example.com/cv");
  });
  it("generează slug dacă lipsește", async () => {
    const res = await createLink(r, { url: "https://example.com" });
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.link.slug).toMatch(/^[a-z0-9]{6}$/);
  });
  it("respinge duplicat fără să suprascrie", async () => {
    await createLink(r, { slug: "cv", url: "https://a.com" });
    const res = await createLink(r, { slug: "cv", url: "https://b.com" });
    expect(res).toEqual({ ok: false, error: "Slug-ul există deja." });
    expect(await getLinkUrl(r, "cv")).toBe("https://a.com/");
  });
  it("respinge slug invalid sau rezervat", async () => {
    expect((await createLink(r, { slug: "a b", url: "https://a.com" })).ok).toBe(false);
    expect((await createLink(r, { slug: "admin", url: "https://a.com" })).ok).toBe(false);
  });
  it("respinge URL invalid fără să scrie nimic", async () => {
    expect((await createLink(r, { slug: "x1", url: "javascript:alert(1)" })).ok).toBe(false);
    expect(r.keys()).toEqual([]);
  });
});

describe("getLinkUrl", () => {
  it("returnează null dacă nu există", async () => {
    expect(await getLinkUrl(r, "nope")).toBeNull();
  });
});

describe("listLinks", () => {
  it("ordonează descrescător după creare, cu click-uri și paginare", async () => {
    for (const [i, slug] of ["a1", "b2", "c3"].entries())
      await createLink(r, { slug, url: "https://a.com", now: new Date(1000 + i) });
    await r.incr("clicks:b2");
    await r.incr("clicks:b2");

    const all = await listLinks(r, { offset: 0, limit: 10 });
    expect(all.map((l) => l.slug)).toEqual(["c3", "b2", "a1"]);
    expect(all.find((l) => l.slug === "b2")?.clicks).toBe(2);
    expect(all[0].createdAt).toBe(new Date(1002).toISOString());

    const page = await listLinks(r, { offset: 1, limit: 1 });
    expect(page.map((l) => l.slug)).toEqual(["b2"]);
  });
  it("include top 3 țări (desc) per link", async () => {
    await createLink(r, { slug: "geo", url: "https://a.com" });
    await createLink(r, { slug: "none", url: "https://a.com" });
    for (const [code, n] of [["RO", 5], ["DE", 2], ["US", 7], ["FR", 1]] as const)
      await r.hincrby("stats:geo:country", code, n);

    const all = await listLinks(r, { offset: 0, limit: 10 });
    expect(all.find((l) => l.slug === "geo")?.countries).toEqual([["US", 7], ["RO", 5], ["DE", 2]]);
    expect(all.find((l) => l.slug === "none")?.countries).toEqual([]);
  });
  it("suportă slug-uri numerice", async () => {
    await createLink(r, { slug: "2026", url: "https://a.com" });
    expect((await listLinks(r, { offset: 0, limit: 5 })).map((l) => l.slug)).toEqual(["2026"]);
  });
});

describe("updateLinkUrl", () => {
  it("actualizează URL-ul și updatedAt, păstrează createdAt", async () => {
    await createLink(r, { slug: "cv", url: "https://a.com", now: new Date(1000) });
    const res = await updateLinkUrl(r, "cv", "b.com", new Date(5000));
    expect(res).toEqual({ ok: true });
    expect(await getLinkUrl(r, "cv")).toBe("https://b.com/");
    const [link] = await listLinks(r, { offset: 0, limit: 1 });
    expect(link.createdAt).toBe(new Date(1000).toISOString());
    expect(link.updatedAt).toBe(new Date(5000).toISOString());
  });
  it("erori: inexistent, URL invalid", async () => {
    expect((await updateLinkUrl(r, "nope", "https://a.com")).ok).toBe(false);
    await createLink(r, { slug: "cv", url: "https://a.com" });
    expect((await updateLinkUrl(r, "cv", "ftp://a.com")).ok).toBe(false);
    expect(await getLinkUrl(r, "cv")).toBe("https://a.com/");
  });
});

describe("deleteLink", () => {
  it("curăță toate cheile slug-ului și din zset", async () => {
    await createLink(r, { slug: "cv", url: "https://a.com" });
    await createLink(r, { slug: "keep", url: "https://b.com" });
    await r.incr("clicks:cv");
    await r.hincrby("stats:cv:day", "2026-01-01", 1);
    await r.hincrby("stats:cv:country", "RO", 1);
    await r.hincrby("stats:cv:ref", "direct", 1);

    await deleteLink(r, "cv");

    expect(await getLinkUrl(r, "cv")).toBeNull();
    expect(r.keys().filter((k) => k.includes("cv"))).toEqual([]);
    expect((await listLinks(r, { offset: 0, limit: 10 })).map((l) => l.slug)).toEqual(["keep"]);
  });
});

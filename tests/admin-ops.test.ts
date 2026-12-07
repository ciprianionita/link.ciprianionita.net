import { beforeEach, describe, expect, it } from "vitest";
import { FakeRedis } from "./helpers/fake-redis";
import { createLinkOp, deleteLinkOp, shortUrlFor, updateLinkOp } from "@/lib/admin-ops";
import { getLinkUrl } from "@/lib/links";

let r: FakeRedis;
beforeEach(() => {
  r = new FakeRedis();
});

const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

describe("shortUrlFor", () => {
  it("folosește domeniul scurt", () => {
    expect(shortUrlFor("cv")).toBe("https://link.ciprianionita.net/cv");
  });
});

describe("createLinkOp", () => {
  it("creează cu slug custom și întoarce shortUrl", async () => {
    const res = await createLinkOp(r, form({ url: "example.com", slug: "cv" }));
    expect(res).toEqual({ ok: true, slug: "cv", shortUrl: "https://link.ciprianionita.net/cv" });
    expect(await getLinkUrl(r, "cv")).toBe("https://example.com/");
  });
  it("generează slug când e gol", async () => {
    const res = await createLinkOp(r, form({ url: "https://example.com", slug: "" }));
    expect(res.ok).toBe(true);
    expect(res.slug).toMatch(/^[a-z0-9]{6}$/);
  });
  it("respinge URL lipsă", async () => {
    const res = await createLinkOp(r, new FormData());
    expect(res.ok).toBe(false);
    expect(res.error).toBeTruthy();
  });
  it("respinge URL invalid și slug duplicat", async () => {
    expect((await createLinkOp(r, form({ url: "ftp://x.com" }))).ok).toBe(false);
    await createLinkOp(r, form({ url: "a.com", slug: "x1" }));
    const dup = await createLinkOp(r, form({ url: "b.com", slug: "x1" }));
    expect(dup).toEqual({ ok: false, error: "Slug-ul există deja." });
  });
  it("respinge valori prea lungi sau non-string", async () => {
    expect((await createLinkOp(r, form({ url: "a.com/" + "x".repeat(3000) }))).ok).toBe(false);
    const f = new FormData();
    f.set("url", new Blob(["x"]), "f.txt");
    expect((await createLinkOp(r, f)).ok).toBe(false);
  });
});

describe("updateLinkOp", () => {
  it("actualizează URL-ul", async () => {
    await createLinkOp(r, form({ url: "a.com", slug: "up" }));
    const res = await updateLinkOp(r, form({ slug: "up", url: "b.com" }));
    expect(res.ok).toBe(true);
    expect(await getLinkUrl(r, "up")).toBe("https://b.com/");
  });
  it("eroare pentru slug inexistent sau URL invalid", async () => {
    expect((await updateLinkOp(r, form({ slug: "nope", url: "b.com" }))).ok).toBe(false);
    await createLinkOp(r, form({ url: "a.com", slug: "up" }));
    expect((await updateLinkOp(r, form({ slug: "up", url: "javascript:alert(1)" }))).ok).toBe(false);
  });
});

describe("deleteLinkOp", () => {
  it("șterge linkul", async () => {
    await createLinkOp(r, form({ url: "a.com", slug: "del" }));
    expect(await deleteLinkOp(r, form({ slug: "del" }))).toEqual({ ok: true, slug: "del" });
    expect(await getLinkUrl(r, "del")).toBeNull();
  });
  it("respinge slug lipsă", async () => {
    expect((await deleteLinkOp(r, new FormData())).ok).toBe(false);
  });
});

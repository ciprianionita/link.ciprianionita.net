import { describe, it, expect } from "vitest";
import { validateTargetUrl } from "@/lib/url";

describe("validateTargetUrl", () => {
  it("acceptă https și http", () => {
    expect(validateTargetUrl("https://example.com/a?b=1").ok).toBe(true);
    expect(validateTargetUrl("http://example.com").ok).toBe(true);
  });
  it("adaugă https:// dacă lipsește schema", () => {
    expect(validateTargetUrl("example.com")).toEqual({ ok: true, url: "https://example.com/" });
  });
  it("respinge alte scheme", () => {
    expect(validateTargetUrl("javascript:alert(1)").ok).toBe(false);
    expect(validateTargetUrl("ftp://x.com").ok).toBe(false);
  });
  it("respinge bucle către propriul domeniu", () => {
    expect(validateTargetUrl("https://link.ciprianionita.net/x").ok).toBe(false);
    expect(validateTargetUrl("https://LINK.ciprianionita.net/x").ok).toBe(false);
  });
  it("respinge input invalid / gol / prea lung", () => {
    expect(validateTargetUrl("not a url").ok).toBe(false);
    expect(validateTargetUrl("  ").ok).toBe(false);
    expect(validateTargetUrl("localhost").ok).toBe(false);
    expect(validateTargetUrl("https://a.com/" + "x".repeat(2100)).ok).toBe(false);
  });
});

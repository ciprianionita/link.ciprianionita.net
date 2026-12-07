import { describe, it, expect } from "vitest";
import { validateSlug, generateSlug, RESERVED_SLUGS } from "@/lib/slug";

describe("validateSlug", () => {
  it("acceptă litere mici, cifre, cratimă", () => {
    expect(validateSlug("cv-2026")).toEqual({ ok: true, slug: "cv-2026" });
  });
  it("normalizează la lowercase și trim", () => {
    expect(validateSlug("  GitHub ")).toEqual({ ok: true, slug: "github" });
  });
  it("respinge caractere invalide", () => {
    expect(validateSlug("a b").ok).toBe(false);
    expect(validateSlug("ă").ok).toBe(false);
    expect(validateSlug("").ok).toBe(false);
  });
  it("respinge slug-uri prea lungi (>64)", () => {
    expect(validateSlug("a".repeat(65)).ok).toBe(false);
    expect(validateSlug("a".repeat(64)).ok).toBe(true);
  });
  it("respinge slug-uri rezervate", () => {
    for (const s of RESERVED_SLUGS) expect(validateSlug(s).ok).toBe(false);
  });
  it("respinge cratimă la început/sfârșit", () => {
    expect(validateSlug("-cv").ok).toBe(false);
    expect(validateSlug("cv-").ok).toBe(false);
  });
});

describe("generateSlug", () => {
  it("generează 6 caractere valide", () => {
    const s = generateSlug();
    expect(s).toMatch(/^[a-z0-9]{6}$/);
    expect(validateSlug(s).ok).toBe(true);
  });
});

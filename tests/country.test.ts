import { describe, expect, it } from "vitest";
import { countryFlag, countryName } from "@/lib/country";

describe("countryFlag", () => {
  it("transformă codul ISO în emoji steag", () => {
    expect(countryFlag("RO")).toBe("🇷🇴");
    expect(countryFlag("us")).toBe("🇺🇸");
  });
  it("folosește globul pentru cod necunoscut sau invalid", () => {
    expect(countryFlag("XX")).toBe("🌐");
    expect(countryFlag("")).toBe("🌐");
    expect(countryFlag("ROU")).toBe("🌐");
    expect(countryFlag("1A")).toBe("🌐");
  });
});

describe("countryName", () => {
  it("returnează numele în română", () => {
    expect(countryName("RO")).toBe("România");
    expect(countryName("de")).toBe("Germania");
  });
  it("returnează „Necunoscută” pentru XX sau cod invalid", () => {
    expect(countryName("XX")).toBe("Necunoscută");
    expect(countryName("")).toBe("Necunoscută");
    expect(countryName("ROU")).toBe("Necunoscută");
  });
});

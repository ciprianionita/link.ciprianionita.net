import { describe, expect, it } from "vitest";
import { countryFlagCode, countryName } from "@/lib/country";

describe("countryFlagCode", () => {
  it("returnează codul flag-icons (lowercase) pentru țări cunoscute", () => {
    expect(countryFlagCode("RO")).toBe("ro");
    expect(countryFlagCode("us")).toBe("us");
    expect(countryFlagCode(" gb ")).toBe("gb");
  });
  it("folosește „xx” pentru cod necunoscut, invalid sau fără steag", () => {
    expect(countryFlagCode("XX")).toBe("xx");
    expect(countryFlagCode("")).toBe("xx");
    expect(countryFlagCode("ROU")).toBe("xx");
    expect(countryFlagCode("1A")).toBe("xx");
    expect(countryFlagCode("QZ")).toBe("xx"); // format valid, dar fără steag
    expect(countryFlagCode("gb-eng")).toBe("xx"); // doar coduri ISO de 2 litere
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

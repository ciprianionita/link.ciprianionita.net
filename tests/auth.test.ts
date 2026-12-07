import { describe, it, expect } from "vitest";
import { isAllowedLogin } from "@/lib/auth-allow";

describe("isAllowedLogin", () => {
  it("acceptă potrivirea exactă", () => {
    expect(isAllowedLogin("ciprianionita", "ciprianionita")).toBe(true);
  });
  it("ignoră majusculele și spațiile", () => {
    expect(isAllowedLogin("CiprianIonita", " ciprianionita ")).toBe(true);
  });
  it("respinge alt login", () => {
    expect(isAllowedLogin("someone-else", "ciprianionita")).toBe(false);
    expect(isAllowedLogin("ciprianionita2", "ciprianionita")).toBe(false);
  });
  it("env lipsă/gol → respinge tot", () => {
    expect(isAllowedLogin("ciprianionita", undefined)).toBe(false);
    expect(isAllowedLogin("ciprianionita", "")).toBe(false);
    expect(isAllowedLogin("", "")).toBe(false);
  });
  it("login lipsă → respinge", () => {
    expect(isAllowedLogin(undefined, "ciprianionita")).toBe(false);
    expect(isAllowedLogin(null, "ciprianionita")).toBe(false);
    expect(isAllowedLogin("", "ciprianionita")).toBe(false);
  });
  it("login non-string → respinge", () => {
    expect(isAllowedLogin(123, "ciprianionita")).toBe(false);
  });
});

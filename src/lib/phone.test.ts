import { describe, it, expect } from "vitest";
import { toSaudiE164 } from "./phone";
describe("toSaudiE164", () => {
  it("handles local 05 format", () => expect(toSaudiE164("0512345678")).toBe("+966512345678"));
  it("handles Arabic digits", () => expect(toSaudiE164("٠٥١٢٣٤٥٦٧٨")).toBe("+966512345678"));
  it("handles 00966 and spaces", () => expect(toSaudiE164("00966 51 234 5678")).toBe("+966512345678"));
  it("rejects non-mobile", () => expect(toSaudiE164("0112345678")).toBeNull());
});

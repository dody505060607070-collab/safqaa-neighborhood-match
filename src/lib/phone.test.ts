import { describe, it, expect } from "vitest";
import { toSaudiE164 } from "./phone";
describe("toSaudiE164", () => {
  it("handles local 05 format", () => expect(toSaudiE164("0512345678")).toBe("+966512345678"));
  it("handles Arabic digits", () => expect(toSaudiE164("٠٥١٢٣٤٥٦٧٨")).toBe("+966512345678"));
  it("handles 00966 and spaces", () => expect(toSaudiE164("00966 51 234 5678")).toBe("+966512345678"));
  it("rejects non-mobile", () => expect(toSaudiE164("0112345678")).toBeNull());
});
import { toE164, phoneDisplay } from "./phone";
describe("toE164", () => {
  it("defaults to Saudi", () => expect(toE164("0558654332")).toBe("+966558654332"));
  it("accepts Egyptian owner number with +20", () => expect(toE164("+201222576172")).toBe("+201222576172"));
  it("accepts Egyptian local format with cc 20", () => expect(toE164("01222576172", "20")).toBe("+201222576172"));
  it("rejects invalid Egyptian mobile", () => expect(toE164("+20123")).toBeNull());
  it("rejects Saudi landline even with +966", () => expect(toE164("+966112345678")).toBeNull());
  it("displays Saudi national digits with +966", () => expect(phoneDisplay("558654332")).toBe("+966 558654332"));
});

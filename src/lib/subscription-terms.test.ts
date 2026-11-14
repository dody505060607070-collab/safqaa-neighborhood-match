import { describe, expect, it } from "vitest";
import { TERMS, termEnd } from "./subscription-terms";

describe("subscription terms set by the owner", () => {
  it("free trial lasts exactly 14 days", () => expect(termEnd("2026-11-14", "trial14")).toBe("2026-11-28"));
  it("free trial is recorded as a trial, not a paid contract", () => expect(TERMS.find((t) => t.id === "trial14")?.source).toBe("trial"));
  it("one month keeps the day of month", () => expect(termEnd("2026-11-14", "month1")).toBe("2026-12-14"));
  it("month end clamps to the shorter month", () => expect(termEnd("2026-01-31", "month1")).toBe("2026-02-28"));
  it("one year", () => expect(termEnd("2026-11-14", "year1")).toBe("2027-11-14"));
  it("custom duration uses the owner's day count", () => expect(termEnd("2026-11-14", "custom", 45)).toBe("2026-12-29"));
  it("custom duration needs a positive whole number of days", () => { expect(termEnd("2026-11-14", "custom", 0)).toBeNull(); expect(termEnd("2026-11-14", "custom")).toBeNull(); });
});

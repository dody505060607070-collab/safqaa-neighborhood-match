import { describe, expect, it } from "vitest";
import { officeCanReceive, officeHistoryAccess, trialEnd, type MatchOffice, type MatchRequest } from "./matching";

const req: MatchRequest = { city: "بريدة", districts: ["الريان", "سلطانة"], type: "apartment", purpose: "rent", status: "active" };
const buraydah: MatchOffice = { status: "approved", entitlement: "trial_active", coverage: [{ city: "بريدة", districts: ["الريان"] }], types: ["apartment"], purposes: ["rent"] };

describe("request distribution", () => {
  it("office in Buraydah covering the district receives it", () => expect(officeCanReceive(buraydah, req)).toBe(true));
  it("Riyadh office does not receive a Buraydah request", () =>
    expect(officeCanReceive({ ...buraydah, coverage: [{ city: "الرياض", districts: "all" }] }, req)).toBe(false));
  it("unapproved office receives nothing", () => expect(officeCanReceive({ ...buraydah, status: "pending" }, req)).toBe(false));
  it("expired trial receives nothing", () => expect(officeCanReceive({ ...buraydah, entitlement: "expired" }, req)).toBe(false));
  it("closed request receives no new offers", () => expect(officeCanReceive(buraydah, { ...req, status: "closed" })).toBe(false));
  it("'all districts' covers any district of the city", () =>
    expect(officeCanReceive({ ...buraydah, coverage: [{ city: "بريدة", districts: "all" }] }, { ...req, districts: ["الإسكان"] })).toBe(true));
  it("a request for all districts reaches any office covering the city", () =>
    expect(officeCanReceive(buraydah, { ...req, districts: "all" })).toBe(true));
  it("purpose must match", () => expect(officeCanReceive(buraydah, { ...req, purpose: "buy" })).toBe(false));
  it("city-only office (no type or purpose chosen) receives every request in its city", () => {
    const cityOnly: MatchOffice = { ...buraydah, coverage: [{ city: "بريدة", districts: "all" }], types: [], purposes: [] };
    expect(officeCanReceive(cityOnly, { ...req, type: "villa", purpose: "buy" })).toBe(true);
    expect(officeCanReceive(cityOnly, { ...req, city: "عنيزة" })).toBe(false);
  });
  it("trial lasts 14 days", () => expect(trialEnd("2026-11-01T00:00:00.000Z")).toBe("2026-11-15T00:00:00.000Z"));
  it('revoked offices cannot read existing customer history', () => {
    expect(officeHistoryAccess('suspended')).toBe(false);
    expect(officeHistoryAccess('rejected')).toBe(false);
    expect(officeHistoryAccess('needs_info')).toBe(false);
    expect(officeHistoryAccess('pending')).toBe(false);
  });
  it('approved offices retain history when their subscription expires', () => {
    expect(officeHistoryAccess('approved')).toBe(true);
    expect(officeCanReceive({ ...buraydah, entitlement: 'expired' }, req)).toBe(false);
  });
});

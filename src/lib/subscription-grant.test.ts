import { describe, expect, it } from "vitest";
import { grantPlan } from "./subscription-terms";

describe("subscription set by the owner after a contract request", () => {
  it("total days = free days + paid days", () => expect(grantPlan({ starts: "2026-11-14", free: 14, paid: 30, amount: 500 })).toMatchObject({ total: 44 }));
  it("last covered day counts the start day", () => expect(grantPlan({ starts: "2026-11-14", free: 14, paid: 0, amount: null })).toMatchObject({ lastDay: "2026-11-27" }));
  it("only free days is a free trial", () => expect(grantPlan({ starts: "2026-11-14", free: 14, paid: 0, amount: null })).toMatchObject({ source: "trial" }));
  it("any paid days is a paid subscription", () => expect(grantPlan({ starts: "2026-11-14", free: 0, paid: 30, amount: 300 })).toMatchObject({ source: "contract" }));
  it("paid days need the amount paid", () => expect(grantPlan({ starts: "2026-11-14", free: 0, paid: 30, amount: null })).toHaveProperty("error"));
  it("zero days is rejected", () => expect(grantPlan({ starts: "2026-11-14", free: 0, paid: 0, amount: 0 })).toHaveProperty("error"));
  it("negative amount is rejected", () => expect(grantPlan({ starts: "2026-11-14", free: 0, paid: 30, amount: -1 })).toHaveProperty("error"));
});

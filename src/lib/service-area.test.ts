import { expect, it } from "vitest";
import { REGIONS } from "./regions";
import { SERVICE_CITIES, serviceDistricts } from "./service-area";

it("offers only Riyadh and Qassim as request cities", () => {
  expect([...SERVICE_CITIES]).toEqual(["الرياض", "القصيم"]);
});
it("lists Riyadh neighbourhoods only for Riyadh", () => {
  const names = serviceDistricts(REGIONS, "الرياض").map((d) => d.name);
  expect(names).toContain("النرجس");
  expect(names.some((n) => REGIONS["القصيم"]!["بريدة"]!.includes(n) && !REGIONS["الرياض"]!["الرياض"]!.includes(n))).toBe(false);
});
it("lists Qassim neighbourhoods from its towns, never Riyadh's", () => {
  const ds = serviceDistricts(REGIONS, "القصيم");
  expect(ds.length).toBeGreaterThan(100);
  expect(ds.every((d) => d.town in REGIONS["القصيم"]!)).toBe(true);
  expect(new Set(ds.map((d) => d.name)).size).toBe(ds.length);
});
it("has no neighbourhoods for cities outside the service area", () => {
  expect(serviceDistricts(REGIONS, "جدة")).toEqual([]);
});

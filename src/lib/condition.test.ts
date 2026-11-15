import { expect, it } from "vitest";
import { conditionApplies, conditionReady } from "./condition";

it("asks new or used for apartments, villas and floors", () => {
  expect(["apartment", "villa", "floor"].every(conditionApplies)).toBe(true);
});
it("never asks new or used for land, offices or shops", () => {
  expect(["land", "office", "shop"].some(conditionApplies)).toBe(false);
});
it("requires the answer before continuing for apartments, villas and floors", () => {
  expect(conditionReady("villa", undefined)).toBe(false);
  expect(conditionReady("villa", "used")).toBe(true);
  expect(conditionReady("land", undefined)).toBe(true);
});

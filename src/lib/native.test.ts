import { describe, expect, it } from "vitest";
import { isIosPlatform } from "./native";

describe("native paid-subscription visibility", () => {
  it("hides paid subscriptions only in the iOS native shell", () => {
    expect(isIosPlatform("ios")).toBe(true);
  });
  it("keeps web and Android subscription controls unchanged", () => {
    expect(isIosPlatform("web")).toBe(false);
    expect(isIosPlatform("android")).toBe(false);
    expect(isIosPlatform(undefined)).toBe(false);
  });
});

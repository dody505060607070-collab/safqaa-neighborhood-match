import { describe, expect, it } from "vitest";
import { platformOf, storeLinkFor } from "./app-links";

describe("app download link", () => {
  it("sends Android phones to Google Play", () => {
    expect(platformOf("Mozilla/5.0 (Linux; Android 14; SM-S918B)")).toBe("android");
    expect(storeLinkFor("android", { android: "https://play.google.com/x", ios: null })).toBe("https://play.google.com/x");
  });
  it("sends iPhones and touch iPads to the App Store", () => {
    expect(platformOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)")).toBe("ios");
    expect(platformOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5)).toBe("ios");
    expect(storeLinkFor("ios", { android: null, ios: "https://apps.apple.com/app/id1" })).toBe("https://apps.apple.com/app/id1");
  });
  it("gives no store link while a store page is not live", () => {
    expect(storeLinkFor("android", { android: null, ios: null })).toBeNull();
    expect(storeLinkFor("other", { android: "a", ios: "b" })).toBeNull();
    expect(platformOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0)).toBe("other");
  });
});

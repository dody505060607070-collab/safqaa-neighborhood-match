import { describe, expect, it } from "vitest";
import { externalNativeLink, isIosPlatform } from "./native";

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

describe('native external links', () => {
  it('opens WhatsApp, calls, mail and maps outside the shell', () => {
    for (const url of ['https://wa.me/201000000000', 'tel:+201000000000', 'mailto:help@example.test', 'https://www.openstreetmap.org/?mlat=24', 'https://www.google.com/maps?q=24,46']) expect(externalNativeLink(url)).toBe(true);
  });
  it('keeps app pages internal and rejects lookalike map hosts', () => {
    expect(externalNativeLink('https://safqa.website/contact')).toBe(false);
    expect(externalNativeLink('https://wa.me.evil.example')).toBe(false);
    expect(externalNativeLink('javascript:alert(1)')).toBe(false);
  });
});

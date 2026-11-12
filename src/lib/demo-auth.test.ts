import { describe, expect, it } from "vitest";
import { demoRole } from "./demo-auth";

describe("demo SMS roles", () => {
  it("never grants administrative authority", () => {
    expect(demoRole("admin")).toBe("client");
  });
  it("preserves office onboarding without approving the office", () => {
    expect(demoRole("office")).toBe("office");
  });
});
import { describe, expect, it } from "vitest";
import { validateAttachment } from "./attachments";
describe("private attachments", () => {
  it("rejects files larger than the existing ten megabyte bucket limit", () => {
    expect(() => validateAttachment({ size: 10485761, type: "application/pdf" })).toThrow();
    expect(() => validateAttachment({ size: 10485760, type: "application/pdf" })).not.toThrow();
  });
  it("rejects active document types", () => {
    expect(() => validateAttachment({ size: 100, type: "image/svg+xml" })).toThrow();
    expect(() => validateAttachment({ size: 100, type: "text/html" })).toThrow();
    expect(() => validateAttachment({ size: 100, type: "image/png" })).not.toThrow();
  });
});

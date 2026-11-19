import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it("neutralizes formula-leading text", () => {
    expect(csvCell("=HYPERLINK(\"http://x\")")).toBe(`"'=HYPERLINK(""http://x"")"`);
    expect(csvCell("+cmd|' /C calc'!A0")).toBe(`"'+cmd|' /C calc'!A0"`);
    expect(csvCell("-2+3")).toBe(`"'-2+3"`);
    expect(csvCell("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
    expect(csvCell("\t=1")).toBe(`"'\t=1"`);
    expect(csvCell("\r=1")).toBe(`"'\r=1"`);
  });
  it("keeps ordinary values and plain numbers", () => {
    expect(csvCell("محمد")).toBe(`"محمد"`);
    expect(csvCell("+966500000000")).toBe(`"+966500000000"`);
    expect(csvCell(12)).toBe(`"12"`);
    expect(csvCell(null)).toBe(`""`);
    expect(csvCell('a "b"')).toBe(`"a ""b"""`);
  });
  it("builds a BOM-prefixed document", () => {
    expect(toCsv([["a", "=b"], [1, 2]])).toBe(`\ufeff"a","'=b"\r\n"1","2"`);
  });
});

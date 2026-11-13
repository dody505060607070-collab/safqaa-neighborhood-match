import { describe, expect, it } from "vitest";
import { paginate } from "./pagination";
describe("paginated requests", () => {
  it("does not repeat or lose requests between pages", () => {
    const rows = Array.from({ length: 41 }, (_, id) => id);
    expect([1, 2, 3].flatMap((p) => paginate(rows, p).items)).toEqual(rows);
    expect(paginate(rows, 1).items).toHaveLength(20);
    expect(paginate(rows, 3).items).toEqual([40]);
  });
  it("clamps the page when filtering reduces results", () => {
    expect(paginate([1, 2], 7)).toEqual({ page: 1, pages: 1, items: [1, 2] });
  });
});
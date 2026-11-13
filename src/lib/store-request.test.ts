import { beforeEach, describe, expect, it, vi } from "vitest";
const saveRequest = vi.hoisted(() => vi.fn());
vi.mock("./market", () => ({ saveRequest }));
import { getState, replaceState, submitRequest } from "./store";
import { SEED_REQUESTS } from "./data";
describe("request acknowledgement and retries", () => {
  beforeEach(() => { saveRequest.mockReset(); replaceState({ ...getState(), cloudUser: "test-owner", requests: [] }); });
  it("keeps one request when a draft is submitted twice with the same id", async () => {
    const row = { ...SEED_REQUESTS[0], id: "SF-retry", ownerId: "test-owner", demo: false };
    saveRequest.mockResolvedValue(row);
    await submitRequest(row as Parameters<typeof submitRequest>[0]);
    await submitRequest(row as Parameters<typeof submitRequest>[0]);
    expect(getState().requests.map((r) => r.id)).toEqual(["SF-retry"]);
  });
  it("does not add an unacknowledged cloud request", async () => {
    saveRequest.mockRejectedValue(new Error("offline"));
    const row = { ...SEED_REQUESTS[0], id: "SF-failed" };
    await expect(submitRequest(row as Parameters<typeof submitRequest>[0])).rejects.toThrow("offline");
    expect(getState().requests).toEqual([]);
  });
});
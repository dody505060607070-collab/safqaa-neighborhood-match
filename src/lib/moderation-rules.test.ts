import { describe, expect, it } from "vitest";
import { pairBlocked } from "./moderation-rules";

describe("conversation blocking", () => {
  const blocks = [{ blocker_id: "client-1", blocked_id: "office-1" }];

  it("stops the blocked office from messaging or offering to the blocking client", () => {
    expect(pairBlocked(blocks, "office-1", "client-1")).toBe(true);
  });

  it("also suspends messages from the blocker until they unblock", () => {
    expect(pairBlocked(blocks, "client-1", "office-1")).toBe(true);
  });

  it("does not block unrelated conversations", () => {
    expect(pairBlocked(blocks, "office-2", "client-1")).toBe(false);
    expect(pairBlocked([], "office-1", "client-1")).toBe(false);
  });
});

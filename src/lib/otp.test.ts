import { describe, expect, it } from "vitest";
import { canSend, checkCodeState, OTP_MAX_ATTEMPTS } from "./otp";

const t0 = Date.parse("2026-11-13T12:00:00Z");
const row = (o: Partial<Record<string, unknown>> = {}) => ({ expires_at: new Date(t0 + 600_000).toISOString(), attempts: 0, sends_window_start: new Date(t0).toISOString(), sends_in_window: 1, last_sent_at: new Date(t0).toISOString(), ...o }) as never;

describe("whatsapp login code rules", () => {
  it("blocks a resend within 60 seconds", () => { expect(canSend(row(), t0 + 30_000)).toEqual({ ok: false, waitSec: 30 }); });
  it("allows a resend after 60 seconds", () => { expect(canSend(row(), t0 + 61_000).ok).toBe(true); });
  it("allows at most 5 sends per hour", () => { expect(canSend(row({ sends_in_window: 5 }), t0 + 120_000).ok).toBe(false); });
  it("resets the hourly limit after an hour", () => { expect(canSend(row({ sends_in_window: 5 }), t0 + 3600_000)).toMatchObject({ ok: true, count: 1 }); });
  it("expires codes after 10 minutes", () => { expect(checkCodeState(row(), t0 + 601_000)).toBe("expired"); });
  it("locks after 5 wrong attempts", () => { expect(checkCodeState(row({ attempts: OTP_MAX_ATTEMPTS }), t0)).toBe("locked"); });
});

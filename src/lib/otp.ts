import { toE164 } from "./phone";

/** Pure rules for WhatsApp login codes (shared by server functions and tests). */
export const OTP_TTL_MS = 10 * 60 * 1000; // a code is valid for 10 minutes
export const OTP_RESEND_MS = 60 * 1000; // at least 60s between sends
export const OTP_MAX_SENDS_PER_HOUR = 5;
export const OTP_MAX_ATTEMPTS = 5;

export type OtpRow = { expires_at: string; attempts: number; sends_window_start: string; sends_in_window: number; last_sent_at: string };

/** Can we send a new code now? Returns the next window counters, or a reason. */
export function canSend(row: OtpRow | null, now: number): { ok: true; windowStart: number; count: number } | { ok: false; waitSec: number } {
  if (!row) return { ok: true, windowStart: now, count: 1 };
  const last = Date.parse(row.last_sent_at);
  if (now - last < OTP_RESEND_MS) return { ok: false, waitSec: Math.ceil((OTP_RESEND_MS - (now - last)) / 1000) };
  const ws = Date.parse(row.sends_window_start);
  if (now - ws >= 3600_000) return { ok: true, windowStart: now, count: 1 };
  if (row.sends_in_window >= OTP_MAX_SENDS_PER_HOUR) return { ok: false, waitSec: Math.ceil((3600_000 - (now - ws)) / 1000) };
  return { ok: true, windowStart: ws, count: row.sends_in_window + 1 };
}

export function checkCodeState(row: OtpRow | null, now: number): "missing" | "expired" | "locked" | "ok" {
  if (!row) return "missing";
  if (Date.parse(row.expires_at) < now) return "expired";
  if (row.attempts >= OTP_MAX_ATTEMPTS) return "locked";
  return "ok";
}

/** Synthetic login email for phone-only accounts (never shown to users). */
export const phoneLoginEmail = (digits: string) => `p${digits}@phone.safqa.app`;

/** Reviewer bypass is enabled only by complete, valid server-side configuration. */
export function isReviewLogin(digits: string, reviewPhone: string | undefined, reviewCode: string | undefined) {
  const normalized = reviewPhone && /^\+[1-9]\d{7,14}$/.test(reviewPhone) ? toE164(reviewPhone) : null;
  return Boolean(normalized && /^\d{6}$/.test(reviewCode ?? "") && normalized.slice(1) === digits);
}

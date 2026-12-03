import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OTP_MAX_ATTEMPTS } from "./otp";

const mocks = vi.hoisted(() => ({
  row: null as any,
  roles: [] as { role: string }[],
  upsert: vi.fn(async (_value: unknown) => ({ error: null })),
  update: vi.fn(async (_value: unknown) => ({ error: null })),
  loadWaCfg: vi.fn(async () => null),
  send: vi.fn(),
  generateLink: vi.fn(async () => ({ data: { properties: { hashed_token: "fake-one-time-token" } }, error: null })),
}));

vi.mock("@tanstack/react-start", () => ({
  createServerFn: () => ({ inputValidator: (validate: (input: any) => any) => ({
    handler: (fn: (input: any) => Promise<any>) => (input: any) => fn({ data: validate(input.data) }),
  }) }),
}));
vi.mock("@/lib/wa-server", () => ({ loadWaCfg: mocks.loadWaCfg, waSendText: mocks.send, waStatus: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: {
  from: (table: string) => {
    const query: any = {
      select: () => query,
      eq: () => query,
      maybeSingle: async () => ({ data: table === "phone_otps" ? mocks.row : null, error: null }),
      upsert: mocks.upsert,
      update: (value: unknown) => { mocks.update(value); return query; },
      delete: () => ({ eq: () => ({ eq: () => ({ select: async () => ({ data: [{ phone: "201000000000" }], error: null }) }) }) }),
      then: (resolve: (value: unknown) => unknown) => resolve({ data: table === "user_roles" ? mocks.roles : null, error: null }),
    };
    return query;
  },
  rpc: async () => ({ data: [{ id: "fake-client-id", email: "fake-client@example.test" }], error: null }),
  auth: { admin: {
    updateUserById: async () => ({ error: null }),
    generateLink: mocks.generateLink,
  } },
} }));

import { sendPhoneCode, verifyPhoneCode } from "./phone-auth.functions";

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("REVIEW_PHONE", "+201000000000");
  vi.stubEnv("REVIEW_CODE", "123456");
  mocks.roles = [];
  mocks.row = {
    code_hash: "review:fake-digest", salt: "fake-salt", attempts: 0,
    expires_at: new Date(Date.now() + 600_000).toISOString(),
    last_sent_at: new Date(Date.now() - 120_000).toISOString(),
    sends_window_start: new Date().toISOString(), sends_in_window: 1,
  };
});
afterEach(() => vi.unstubAllEnvs());

describe("reviewer sign-in server path", () => {
  it("requests reviewer verification without contacting WhatsApp", async () => {
    const result = await sendPhoneCode({ data: { phone: "+201000000000" } });
    expect(result.status).toBe("review");
    expect(mocks.loadWaCfg).not.toHaveBeenCalled();
    expect(mocks.send).not.toHaveBeenCalled();
    expect(mocks.upsert).toHaveBeenCalledOnce();
  });
  it("disables an outstanding review code when either secret is missing", async () => {
    for (const name of ["REVIEW_PHONE", "REVIEW_CODE"]) {
      vi.stubEnv(name, "");
      expect(await verifyPhoneCode({ data: { phone: "+201000000000", code: "123456" } })).toEqual({ ok: false, reason: "missing" });
      vi.stubEnv(name, name === "REVIEW_PHONE" ? "+201000000000" : "123456");
    }
    expect(mocks.generateLink).not.toHaveBeenCalled();
  });
  it("counts an incorrect reviewer code against the existing attempt limit", async () => {
    const result = await verifyPhoneCode({ data: { phone: "+201000000000", code: "654321" } });
    expect(result).toEqual({ ok: false, reason: "wrong", left: 4 });
    expect(mocks.update).toHaveBeenCalledWith({ attempts: 1 });
  });
  it("rejects even a correct reviewer code after five wrong attempts", async () => {
    mocks.row.attempts = OTP_MAX_ATTEMPTS;
    expect(await verifyPhoneCode({ data: { phone: "+201000000000", code: "123456" } })).toEqual({ ok: false, reason: "locked" });
    expect(mocks.generateLink).not.toHaveBeenCalled();
  });
  it("returns a client-only one-time session for the matching review code", async () => {
    const result = await verifyPhoneCode({ data: { phone: "+201000000000", code: "123456" } });
    expect(result).toEqual({ ok: true, tokenHash: "fake-one-time-token", clientOnly: true });
  });
  it("refuses a reviewer identity that has a staff role", async () => {
    mocks.roles = [{ role: "admin" }];
    await expect(verifyPhoneCode({ data: { phone: "+201000000000", code: "123456" } })).rejects.toThrow("رقم المراجعة يجب أن يخص حساب عميل عاديًا");
    expect(mocks.generateLink).not.toHaveBeenCalled();
  });
});
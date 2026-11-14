import { createServerFn } from "@tanstack/react-start";
import { toE164 } from "@/lib/phone";
import { loadWaCfg, waSendText, waStatus } from "@/lib/wa-server";
import { canSend, checkCodeState, OTP_TTL_MS, phoneLoginEmail } from "@/lib/otp";

const digitsOf = (phone: string) => { const e = toE164(phone); if (!e) throw new Error("رقم جوال غير صالح"); return e.slice(1); };
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const hash = async (salt: string, code: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${code}`)));
const admin = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;

async function sendWhatsapp(db: any, digits: string, text: string): Promise<"sent" | "not_configured" | "disconnected"> {
  const c = await loadWaCfg(db);
  if (!c) return "not_configured";
  // A linked number that was logged out on the phone silently drops messages, so check first.
  const st = await waStatus(c).catch(() => null);
  if (!st?.connected) return "disconnected";
  try { await waSendText(c, digits, text); } catch { throw new Error("تعذّر إرسال الرمز عبر واتساب"); }
  return "sent";
}

export const sendPhoneCode = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string }) => ({ digits: digitsOf(String(d?.phone ?? "")) }))
  .handler(async ({ data }) => {
    const db = await admin();
    const now = Date.now();
    const { data: row, error: readError } = await db.from("phone_otps").select("*").eq("phone", data.digits).maybeSingle();
    if (readError) throw new Error("تعذّر قراءة حالة التحقق");
    const gate = canSend(row as any, now);
    if (!gate.ok) return { status: "wait" as const, waitSec: gate.waitSec };
    const code = String((crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % 1_000_000).padStart(6, "0");
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
    const sent = await sendWhatsapp(db, data.digits, `رمز الدخول إلى صفقة: ${code}\nصالح لمدة 10 دقائق. لا تشاركه مع أحد.`);
    if (sent !== "sent") return { status: sent };
    const { error } = await db.from("phone_otps").upsert({ phone: data.digits, code_hash: await hash(salt, code), salt, expires_at: new Date(now + OTP_TTL_MS).toISOString(), attempts: 0, sends_window_start: new Date(gate.windowStart).toISOString(), sends_in_window: gate.count, last_sent_at: new Date(now).toISOString() });
    if (error) throw new Error(error.message);
    return { status: "sent" as const };
  });

/** Verifies the WhatsApp code, ensures an account with a confirmed phone, and returns a one-time sign-in token. */
export const verifyPhoneCode = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string; code: string; name?: string }) => {
    const code = String(d?.code ?? ""); if (!/^\d{6}$/.test(code)) throw new Error("أدخل الرمز كاملًا");
    return { digits: digitsOf(String(d?.phone ?? "")), code, name: String(d?.name ?? "").trim().slice(0, 80) };
  })
  .handler(async ({ data }) => {
    const db = await admin();
    const now = Date.now();
    const { data: row, error: readError } = await db.from("phone_otps").select("*").eq("phone", data.digits).maybeSingle();
    if (readError) throw new Error("تعذّر قراءة حالة التحقق");
    const st = checkCodeState(row as any, now);
    if (st !== "ok") return { ok: false as const, reason: st };
    if (!row) return { ok: false as const, reason: "missing" as const };
    if ((await hash(row.salt, data.code)) !== row.code_hash) {
      const attempt = await db.from("phone_otps").update({ attempts: row.attempts + 1 }).eq("phone", data.digits);
      if (attempt.error) throw new Error("تعذّر حفظ محاولة التحقق");
      return { ok: false as const, reason: "wrong" as const, left: Math.max(0, 4 - row.attempts) };
    }
    // Atomically consume this exact code; a parallel verification cannot reuse it.
    const consumed = await db.from("phone_otps").delete().eq("phone", data.digits).eq("code_hash", row.code_hash).select("phone");
    if (consumed.error) throw new Error("تعذّر إتمام التحقق");
    if (!consumed.data?.length) return { ok: false as const, reason: "missing" as const };
    const identity = await db.rpc("phone_auth_identity", { _phone: data.digits });
    if (identity.error) throw new Error("تعذّر استعادة حساب الهاتف");
    const existing = identity.data?.[0];
    let email = existing?.email || phoneLoginEmail(data.digits);
    if (existing) {
      const updated = await db.auth.admin.updateUserById(existing.id, { phone: data.digits, phone_confirm: true, ...(!existing.email ? { email, email_confirm: true } : {}) });
      if (updated.error) throw new Error("تعذّر تأكيد حساب الهاتف");
    } else {
      const created = await db.auth.admin.createUser({ email, email_confirm: true, phone: data.digits, phone_confirm: true, user_metadata: data.name ? { full_name: data.name } : {} });
      if (created.error) throw new Error("تعذّر إنشاء حساب الهاتف");
      email = created.data.user?.email || email;
    }
    const link = await db.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error || !link.data.properties?.hashed_token) throw new Error(link.error?.message ?? "تعذّر إنشاء جلسة الدخول");
    return { ok: true as const, tokenHash: link.data.properties.hashed_token };
  });

import { createServerFn } from "@tanstack/react-start";
import { toSaudiE164 } from "@/lib/phone";
import { canSend, checkCodeState, OTP_TTL_MS, phoneLoginEmail } from "@/lib/otp";

const digitsOf = (phone: string) => { const e = toSaudiE164(phone); if (!e) throw new Error("رقم جوال غير صالح"); return e.slice(1); };
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const hash = async (salt: string, code: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${salt}:${code}`)));
const admin = async () => (await import("@/integrations/supabase/client.server")).supabaseAdmin;

async function sendWhatsapp(db: any, digits: string, text: string): Promise<"sent" | "not_configured"> {
  const { data: c } = await db.from("whatsapp_config").select("provider, api_url, instance, api_key").eq("id", 1).maybeSingle();
  if (!c?.api_url || !c?.api_key) return "not_configured";
  const isEvo = c.provider === "evolution";
  const url = isEvo ? `${c.api_url}/message/sendText/${encodeURIComponent(c.instance)}` : `${c.api_url}/api/sendText`;
  const headers: Record<string, string> = { "Content-Type": "application/json", ...(isEvo ? { apikey: c.api_key } : { "X-Api-Key": c.api_key }) };
  const body = isEvo ? { number: digits, text } : { session: c.instance, chatId: `${digits}@c.us`, text };
  const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
  if (!res.ok) { const t = await res.text(); console.error(`WhatsApp send failed [${res.status}]: ${t.slice(0, 300)}`); throw new Error(`تعذّر إرسال الرمز عبر واتساب (${res.status})`); }
  return "sent";
}

export const sendPhoneCode = createServerFn({ method: "POST" })
  .inputValidator((d: { phone: string }) => ({ digits: digitsOf(String(d?.phone ?? "")) }))
  .handler(async ({ data }) => {
    const db = await admin();
    const now = Date.now();
    const { data: row } = await db.from("phone_otps").select("*").eq("phone", data.digits).maybeSingle();
    const gate = canSend(row as any, now);
    if (!gate.ok) return { status: "wait" as const, waitSec: gate.waitSec };
    const code = String((crypto.getRandomValues(new Uint32Array(1))[0] ?? 0) % 1_000_000).padStart(6, "0");
    const salt = hex(crypto.getRandomValues(new Uint8Array(16)).buffer);
    const sent = await sendWhatsapp(db, data.digits, `رمز الدخول إلى صفقة: ${code}\nصالح لمدة 10 دقائق. لا تشاركه مع أحد.`);
    if (sent === "not_configured") return { status: "not_configured" as const };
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
    const { data: row } = await db.from("phone_otps").select("*").eq("phone", data.digits).maybeSingle();
    const st = checkCodeState(row as any, now);
    if (st !== "ok") return { ok: false as const, reason: st };
    if ((await hash(row!.salt, data.code)) !== row!.code_hash) {
      await db.from("phone_otps").update({ attempts: row!.attempts + 1 }).eq("phone", data.digits);
      return { ok: false as const, reason: "wrong" as const, left: Math.max(0, 4 - row!.attempts) };
    }
    await db.from("phone_otps").delete().eq("phone", data.digits);
    const email = phoneLoginEmail(data.digits);
    const created = await db.auth.admin.createUser({ email, email_confirm: true, phone: data.digits, phone_confirm: true, user_metadata: data.name ? { full_name: data.name } : {} });
    if (created.error && !/already|registered|exists/i.test(created.error.message)) throw new Error(created.error.message);
    const link = await db.auth.admin.generateLink({ type: "magiclink", email });
    if (link.error || !link.data.properties?.hashed_token) throw new Error(link.error?.message ?? "تعذّر إنشاء جلسة الدخول");
    return { ok: true as const, tokenHash: link.data.properties.hashed_token };
  });

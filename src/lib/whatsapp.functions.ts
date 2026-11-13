import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Cfg = { provider: string; api_url: string; instance: string; api_key: string };

async function loadCfg(supabase: any, userId: string): Promise<Cfg> {
  const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!isAdmin) throw new Error("غير مصرح");
  const { data } = await supabase.from("whatsapp_config").select("provider, api_url, instance, api_key").eq("id", 1).maybeSingle();
  if (!data) throw new Error("لم تُحفظ بيانات الخادم بعد");
  return data as Cfg;
}

export const saveWhatsappConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { provider: string; api_url: string; instance: string; api_key?: string }) => {
    const url = new URL(d.api_url.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("رابط غير صالح");
    if (!["evolution", "waha"].includes(d.provider)) throw new Error("نوع غير مدعوم");
    if (!/^[\w.-]{1,64}$/.test(d.instance.trim())) throw new Error("اسم instance غير صالح");
    return { provider: d.provider, api_url: url.origin + url.pathname.replace(/\/$/, ""), instance: d.instance.trim(), api_key: d.api_key?.trim() || "" };
  })
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("غير مصرح");
    const row: any = { id: 1, provider: data.provider, api_url: data.api_url, instance: data.instance, updated_at: new Date().toISOString() };
    if (data.api_key) row.api_key = data.api_key;
    else {
      const { data: old } = await context.supabase.from("whatsapp_config").select("api_key").eq("id", 1).maybeSingle();
      if (!old) throw new Error("مفتاح الـ API مطلوب");
      row.api_key = old.api_key;
    }
    const { error } = await context.supabase.from("whatsapp_config").upsert(row);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const getWhatsappStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("غير مصرح");
    const { data } = await context.supabase.from("whatsapp_config").select("provider, api_url, instance, updated_at").eq("id", 1).maybeSingle();
    return data ?? null; // api key is never returned to the browser
  });

export const fetchWhatsappQr = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const c = await loadCfg(context.supabase, context.userId);
    const inst = encodeURIComponent(c.instance);
    const isEvo = c.provider === "evolution";
    const url = isEvo ? `${c.api_url}/instance/connect/${inst}` : `${c.api_url}/api/${inst}/auth/qr?format=image`;
    const headers: Record<string, string> = isEvo ? { apikey: c.api_key } : { "X-Api-Key": c.api_key, Accept: "application/json" };
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(10000) });
    const text = await res.text();
    if (!res.ok) return { qr: null, state: null, error: `رد الخادم ${res.status}: ${text.slice(0, 200)}` };
    let j: any = {};
    try { j = JSON.parse(text); } catch { /* ignore */ }
    let qr: string | null = j.base64 ?? j.qrcode?.base64 ?? (j.data ? `data:${j.mimetype ?? "image/png"};base64,${j.data}` : null);
    if (qr && !qr.startsWith("data:")) qr = `data:image/png;base64,${qr}`;
    const state = j.instance?.state ?? j.state ?? null;
    return { qr, state, error: qr || state ? null : "لم يُرجع الخادم رمز QR — قد يكون الرقم مربوطًا بالفعل" };
  });

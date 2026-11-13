import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { loadWaCfg, waLogout, waQr, waStatus } from "@/lib/wa-server";

async function cfgForAdmin(supabase: any, userId: string) {
  const { data: isAdmin } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!isAdmin) throw new Error("غير مصرح");
  return loadWaCfg(supabase);
}

export const getWhatsappStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const c = await cfgForAdmin(context.supabase, context.userId);
    if (!c) return { configured: false, connected: false, number: null as string | null, error: null as string | null };
    try { return { configured: true, ...(await waStatus(c)), error: null }; }
    catch (e: any) { return { configured: true, connected: false, number: null, error: e?.message ?? "تعذّر الوصول للخادم" }; }
  });

export const fetchWhatsappQr = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const c = await cfgForAdmin(context.supabase, context.userId);
    if (!c) throw new Error("خادم واتساب غير مفعّل بعد");
    return waQr(c);
  });

export const disconnectWhatsapp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const c = await cfgForAdmin(context.supabase, context.userId);
    if (!c) throw new Error("خادم واتساب غير مفعّل بعد");
    await waLogout(c);
    return { ok: true };
  });

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
export const deleteAccount = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ confirmation: z.literal("حذف") }).parse(input))
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Identity is supplied only by verified middleware, never by the request data.
    const prefix = `${context.userId}/`;
    for (;;) {
      const { data: files, error } = await supabaseAdmin.storage.from("attachments").list(context.userId, { limit: 100 });
      if (error) throw new Error("تعذّر حذف ملفات الحساب؛ حاول مجددًا");
      if (!files?.length) break;
      const { error: removal } = await supabaseAdmin.storage.from("attachments").remove(files.map((f) => prefix + f.name));
      if (removal) throw new Error("تعذّر حذف ملفات الحساب؛ حاول مجددًا");
    }
    const { error: cleanup } = await context.supabase.rpc("delete_own_app_data");
    if (cleanup) throw new Error("تعذّر إكمال حذف البيانات؛ حاول مجددًا");
    const { error: deletion } = await supabaseAdmin.auth.admin.deleteUser(context.userId);
    if (deletion) throw new Error("حُذفت بيانات التطبيق لكن إغلاق حساب الدخول لم يكتمل؛ أعد المحاولة");
    return { deleted: true };
  });
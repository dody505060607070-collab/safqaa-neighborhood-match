import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

/** Staff check runs as the caller (RLS-scoped client) before any privileged call. */
async function assertStaff(context: { supabase: { rpc: (fn: "is_staff", args: { _uid: string }) => PromiseLike<{ data: unknown; error: unknown }> }; userId: string }, target: string) {
  const { data: staff, error } = await context.supabase.rpc("is_staff", { _uid: context.userId });
  if (error || !staff) throw new Error("غير مصرح");
  if (target === context.userId) throw new Error("لا يمكن تطبيق هذا على حسابك");
  const { data: targetStaff } = await context.supabase.rpc("is_staff", { _uid: target });
  if (targetStaff) throw new Error("لا يمكن تطبيق هذا على حساب إداري");
}

/** Suspend (block sign-in) or reactivate a seeker/office account. */
export const adminSetSuspended = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), suspended: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertStaff(context, data.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.userId, { ban_duration: data.suspended ? "876000h" : "none" });
    if (error) throw new Error("تعذّر تحديث حالة الحساب");
    await supabaseAdmin.from("audit_log").insert({ actor: context.userId, action: data.suspended ? "admin_suspend_user" : "admin_unsuspend_user", detail: { user: data.userId } });
    return { suspended: data.suspended };
  });

/** Permanently delete a seeker/office account: files, app rows (audited), then sign-in identity. */
export const adminDeleteUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), confirmation: z.literal("حذف") }).parse(input))
  .handler(async ({ data, context }) => {
    await assertStaff(context, data.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const prefix = `${data.userId}/`;
    for (;;) {
      const { data: files, error } = await supabaseAdmin.storage.from("attachments").list(data.userId, { limit: 100 });
      if (error) throw new Error("تعذّر حذف ملفات الحساب");
      if (!files?.length) break;
      const { error: removal } = await supabaseAdmin.storage.from("attachments").remove(files.map((f) => prefix + f.name));
      if (removal) throw new Error("تعذّر حذف ملفات الحساب");
    }
    const { error: cleanup } = await context.supabase.rpc("admin_delete_user_data", { _user: data.userId });
    if (cleanup) throw new Error("تعذّر حذف بيانات الحساب");
    const { error: deletion } = await supabaseAdmin.auth.admin.deleteUser(data.userId);
    if (deletion) throw new Error("حُذفت البيانات لكن إغلاق حساب الدخول لم يكتمل؛ أعد المحاولة");
    return { deleted: true };
  });

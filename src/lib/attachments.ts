import { supabase } from "@/integrations/supabase/client";
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export function validateAttachment(file: { size: number; type: string }) {
  if (file.size > MAX_ATTACHMENT_BYTES) throw new Error("حجم الملف يتجاوز 10 ميجابايت");
  if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.type)) throw new Error("اختر صورة JPG أو PNG أو WEBP أو ملف PDF");
}
export async function uploadFile(file: File) {
  validateAttachment(file);
  const { data, error: authError } = await supabase.auth.getUser();
  if (authError || !data.user) throw new Error("سجّل الدخول بحساب حقيقي لرفع الملفات");
  const path = `${data.user.id}/${crypto.randomUUID()}-${file.name.replace(/[^\w.\-]/g, "_")}`;
  const { error } = await supabase.storage.from("attachments").upload(path, file);
  if (error) throw new Error("تعذّر رفع الملف؛ لم يُرفق بالطلب");
  return path;
}
export async function openFile(path: string) {
  const { data, error } = await supabase.storage.from("attachments").createSignedUrl(path, 60);
  if (error || !data?.signedUrl) throw new Error("الملف غير متاح أو لا تملك صلاحية فتحه");
  return data.signedUrl;
}

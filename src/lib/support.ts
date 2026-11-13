import { supabase } from "@/integrations/supabase/client";

export type Ticket = { id: string; ref: string; user_id: string; name: string; category: string; subject: string; body: string; status: "open" | "in_progress" | "closed"; reply: string | null; created_at: string; updated_at: string };
export const TICKET_CATEGORIES = ["شكوى", "استفسار عام", "مشكلة تقنية", "الحساب", "المكتب والاشتراك"] as const;
export const TICKET_STATUS: Record<Ticket["status"], string> = { open: "مفتوحة", in_progress: "قيد المعالجة", closed: "مغلقة" };

/** Own tickets for users; all tickets for staff (RLS decides). */
export async function listTickets(): Promise<Ticket[]> {
  const { data, error } = await supabase.from("support_tickets").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) throw error;
  return (data ?? []) as Ticket[];
}
export async function createTicket(t: { category: string; subject: string; body: string; name: string }) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error("سجّل الدخول برقم جوالك أولًا لإرسال التذكرة");
  const { error } = await supabase.from("support_tickets").insert({ ...t, user_id: u.user.id });
  if (error) throw new Error("تعذّر إرسال التذكرة");
}
export async function updateTicket(id: string, patch: { status?: Ticket["status"]; reply?: string | null }) {
  const { error } = await supabase.from("support_tickets").update(patch).eq("id", id);
  if (error) throw new Error("تعذّر التحديث");
}

import { supabase } from "@/integrations/supabase/client";

export type Ticket = { id: string; ref: string; user_id: string; name: string; category: string; subject: string; body: string; status: "open" | "in_progress" | "closed"; reply: string | null; employee_id: string | null; priority: string; target_at: string | null; closure_version: number; created_at: string; updated_at: string };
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
export async function updateTicket(id: string, patch: { status?: Ticket["status"]; reply?: string | null; employee_id?: string | null; priority?: string; target_at?: string | null }) {
  const { reply, ...changes } = patch;
  if (reply?.trim()) { const r=await supabase.from('ticket_replies').insert({ticket_id:id,body:reply.trim()}); if(r.error) throw new Error('تعذّر حفظ الرد'); }
  const { error } = await supabase.from("support_tickets").update(changes).eq("id", id);
  if (error) throw new Error("تعذّر التحديث");
}
export async function ticketConversation(id:string) { const r=await supabase.from('ticket_replies').select('*').eq('ticket_id',id).order('created_at');if(r.error)throw new Error('تعذّر تحميل الردود');return r.data; }
export async function rateTicket(ticket_id:string,closure_version:number,score:number) { const r=await supabase.from('ticket_ratings').insert({ticket_id,closure_version,score});if(r.error)throw new Error('التقييم متاح لصاحب التذكرة بعد الإغلاق مرة واحدة'); }

/** Staff start an in-app conversation with an account; it appears in that account's help center. */
export async function staffContactUser(user: string, subject: string, body: string) {
  const { error } = await supabase.rpc('staff_contact_user', { _user: user, _subject: subject, _body: body });
  if (error) throw new Error('تعذّر إرسال الرسالة');
}

/** Public support page messages (anyone can send; only staff can read). */
export type ContactMessage = { id: string; name: string; phone: string; email: string | null; message: string; handled: boolean; handled_at: string | null; created_at: string };
export async function sendContactMessage(m: { name: string; phone: string; email: string | null; message: string }) {
  const { data: s } = await supabase.auth.getSession();
  const { error } = await supabase.from("contact_messages").insert({ ...m, user_id: s.session?.user.id ?? null });
  if (error) throw new Error(error.message.includes("too_many_messages") ? "أرسلت رسائل كثيرة، حاول بعد ساعة" : "تعذّر الإرسال، حاول مجددًا");
}
export async function listContactMessages(): Promise<ContactMessage[]> {
  const { data, error } = await supabase.from("contact_messages").select("id,name,phone,email,message,handled,handled_at,created_at").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error("تعذّر تحميل الرسائل");
  return data ?? [];
}
export async function setContactHandled(id: string, handled: boolean) {
  const { error } = await supabase.from("contact_messages").update({ handled }).eq("id", id);
  if (error) throw new Error("تعذّر التحديث");
}

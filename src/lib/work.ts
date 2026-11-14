import { supabase } from "@/integrations/supabase/client";
import { changedOnly, getState, setState } from "./store";
import type { Tables } from "@/integrations/supabase/types";
import { toE164 } from './phone';
import { taskDetails } from './task-details';
export type TeamMember = Tables<"office_members">;
export type WorkTask = Tables<"work_tasks">;
export type AdminEmployee = Tables<'admin_employees'>;
export type TaskDelivery = Tables<'task_deliveries'>;
export async function loadWork() {
  const uid = getState().cloudUser;
  if (!uid) { setState((s) => changedOnly({ team: [], tasks: [], employees: [], taskDeliveries: [] }, s)); return; }
  const members = await supabase.from("office_members").select("*").order("created_at");
  if (members.error) throw new Error("تعذّر تحميل الفريق والمهام");
  const tasks: WorkTask[] = [];
  for (let from = 0; ; from += 200) {
    const result = await supabase.from("work_tasks").select("*").order("created_at", { ascending: false }).order("id").range(from, from + 199);
    if (result.error) throw new Error("تعذّر تحميل الفريق والمهام");
    tasks.push(...result.data);
    if (result.data.length < 200) break;
  }
  const [employees, deliveries] = await Promise.all([supabase.from('admin_employees').select('*').order('created_at'), supabase.from('task_deliveries').select('*').order('created_at', { ascending: false }).limit(500)]);
  if (employees.error || deliveries.error) throw new Error('تعذّر تحميل الموظفين والإرسال');
  if (getState().cloudUser === uid) setState((s) => changedOnly({ team: members.data, tasks, employees: employees.data ?? [], taskDeliveries: deliveries.data ?? [] }, s));
}
export async function saveEmployee(input: { id?: string; name: string; phone: string; job_title: string; active: boolean }) {
  const phone = toE164(input.phone);
  if (!phone) throw new Error('أدخل رقم جوال صحيحًا مع رمز الدولة');
  const row = { ...input, phone, name: input.name.trim() };
  const result = input.id ? await supabase.from('admin_employees').update(row).eq('id', input.id).select().single() : await supabase.from('admin_employees').insert(row).select().single();
  if (result.error) throw new Error('تعذّر حفظ الموظف؛ ربما الرقم مكرر');
  await loadWork();
}
export async function resendTask(id: string, confirmed: boolean) {
  const queued = await supabase.rpc('request_task_resend', { _task: id, _confirmed: confirmed });
  if (queued.error) throw new Error('حدد موظفًا نشطًا وتأكد من مراجعة الإرسال السابق');
  const { sendTaskNow } = await import('./task-delivery.functions');
  const result = await sendTaskNow({ data: { taskId: id } }); await loadWork(); return result;
}
export type DetailedTask = { id?: string; title: string; description: string; due_at: string | null; priority: string; employee_id: string | null; links: string[]; attachment_paths: string[]; status: string };
export async function saveDetailedTask(input: DetailedTask) {
  const row = { title: input.title.trim(), due_at: input.due_at, status: input.status, ...taskDetails(input) };
  const result = input.id ? await supabase.from('work_tasks').update(row).eq('id', input.id).is('office_id', null).select().single() : await supabase.from('work_tasks').insert({ ...row, office_id: null }).select().single();
  if (result.error) throw new Error('تعذّر حفظ المهمة');
  await loadWork();
  if (!row.employee_id) return { state: 'unassigned' };
  try { const { sendTaskNow } = await import('./task-delivery.functions'); const delivery = await sendTaskNow({ data: { taskId: result.data.id } }); await loadWork(); return delivery; } catch { return { state: 'pending' }; }
}
export async function manageMember(email: string, role: string, remove = false) {
  const office = getState().cloudUser;
  if (!office) throw new Error("سجّل الدخول بحساب حقيقي");
  const { error } = await supabase.rpc("manage_office_member", { _office: office, _email: email, _role: role, _remove: remove });
  if (error) throw new Error("تعذّر حفظ العضو؛ تأكد من صلاحيتك والبريد");
  await loadWork();
}
export async function acceptInvite(id: string) {
  const { error } = await supabase.rpc("accept_office_invite", { _id: id });
  if (error) throw new Error("تعذّر قبول الدعوة؛ يجب تأكيد البريد المرتبط بها");
  await loadWork();
}
export async function createTask(title: string, office: string | null, due: string, assignee: string | null) {
  const { error } = await supabase.from("work_tasks").insert({ title: title.trim(), office_id: office, due_at: due ? new Date(due).toISOString() : null, assignee });
  if (error) throw new Error("تعذّر إنشاء المهمة؛ تحقق من صلاحيتك");
  await loadWork();
}
export async function updateTask(id: string, status: string) {
  const { error } = await supabase.from("work_tasks").update({ status }).eq("id", id).select("id").single();
  if (error) throw new Error("تعذّر تحديث المهمة");
  await loadWork();
}

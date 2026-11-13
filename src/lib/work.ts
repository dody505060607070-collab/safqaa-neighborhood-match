import { supabase } from "@/integrations/supabase/client";
import { getState, setState } from "./store";
import type { Tables } from "@/integrations/supabase/types";
export type TeamMember = Tables<"office_members">;
export type WorkTask = Tables<"work_tasks">;
export async function loadWork() {
  const uid = getState().cloudUser;
  if (!uid) { setState(() => ({ team: [], tasks: [] })); return; }
  const members = await supabase.from("office_members").select("*").order("created_at");
  if (members.error) throw new Error("تعذّر تحميل الفريق والمهام");
  const tasks: WorkTask[] = [];
  for (let from = 0; ; from += 200) {
    const result = await supabase.from("work_tasks").select("*").order("created_at", { ascending: false }).order("id").range(from, from + 199);
    if (result.error) throw new Error("تعذّر تحميل الفريق والمهام");
    tasks.push(...result.data);
    if (result.data.length < 200) break;
  }
  if (getState().cloudUser === uid) setState(() => ({ team: members.data, tasks }));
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

import { supabase } from '@/integrations/supabase/client';
import type { Tables } from '@/integrations/supabase/types';
import type { Json } from '@/integrations/supabase/types';
export type AdminRecord = Tables<'admin_records'>;
export type RecordKind = 'filter' | 'branch' | 'document' | 'request_followup' | 'support_template' | 'morning_report' | 'recovery_check';
export async function loadOperations() {
  const [records, subscriptions, contracts, audit, reports, conversationReports, plans, deliveries] = await Promise.all([
    supabase.from('admin_records').select('*').order('updated_at', { ascending: false }),
    supabase.from('subscriptions').select('*').order('ends_at'),
    supabase.from('contract_requests').select('*').order('created_at', { ascending: false }),
    supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(500),
    supabase.from('market_reports').select('*').order('created_at', { ascending: false }),
    supabase.from('conversation_reports').select('*').order('created_at', { ascending: false }).limit(200),
    supabase.from('plans').select('*').order('created_at'),
    supabase.from('morning_deliveries').select('*').order('created_at',{ascending:false}).limit(100),
  ]);
  for (const r of [records, subscriptions, contracts, audit, reports, conversationReports, plans, deliveries]) if (r.error) throw new Error('تعذّر تحميل عمليات الإدارة');
  return { records: records.data ?? [], subscriptions: subscriptions.data ?? [], contracts: contracts.data ?? [], audit: audit.data ?? [], reports: reports.data ?? [], conversationReports: conversationReports.data ?? [], plans: plans.data ?? [], morning: deliveries.data??[] };
}
export async function saveRecord(kind: RecordKind, subject_id: string, data: Record<string, Json | undefined>, id?: string) {
  const row = { kind, subject_id, data: data as NonNullable<Json> };
  const r = id ? await supabase.from('admin_records').update(row).eq('id', id).select().single() : await supabase.from('admin_records').insert(row).select().single();
  if (r.error) throw new Error('تعذّر حفظ السجل أو لا تملك صلاحية');
  return r.data;
}
export async function removeRecord(id: string) { const r = await supabase.from('admin_records').delete().eq('id', id); if (r.error) throw new Error('تعذّر إزالة السجل'); }
export async function changeSubscription(id: string, action: string, end: string, reason: string) {
  const r = await supabase.rpc('subscription_change', { _id: id, _action: action, _ends_at: end || new Date().toISOString(), _reason: reason });
  if (r.error) throw new Error('أدخل سببًا وتاريخ تمديد لاحقًا وتأكد من صلاحيتك');
}
export async function activateSubscription(office_user_id: string, office_name: string, plan_id: string, ends_at: string, opts: { starts_at?: string; source?: 'trial' | 'contract' } = {}) {
  const starts = opts.starts_at ? new Date(`${opts.starts_at}T00:00:00`).toISOString() : new Date().toISOString();
  const r = await supabase.from('subscriptions').insert({ office_user_id, office_name, plan_id: plan_id || null, starts_at: starts, ends_at: new Date(`${ends_at.slice(0, 10)}T23:59:59`).toISOString(), source: opts.source ?? 'contract' }).select().single();
  if (r.error) throw new Error('تعذّر تفعيل الاشتراك'); return r.data;
}
export async function grantSubscription(input: { contract: string | null; office: string; starts: string; free: number; paid: number; amount: number | null; plan: string | null }) {
  const r = await supabase.rpc('subscription_from_contract', { _contract: input.contract as string, _office: input.office, _starts: input.starts, _free: input.free, _paid: input.paid, _amount: input.amount as number, _plan: input.plan as string });
  if (r.error) throw new Error(/Office not found/.test(r.error.message) ? 'هذا الحساب ليس مكتبًا بعد؛ حوّله إلى مكتب أولًا' : 'تعذّر حفظ الاشتراك؛ تحقق من الأيام والمبلغ وصلاحيتك');
  return r.data;
}
export async function updateContract(id: string, patch: { employee_id?: string | null; follow_up_at?: string | null; status?: string; attachment_paths?: string[] }) {
  const r = await supabase.from('contract_requests').update(patch).eq('id', id).select().single(); if (r.error) throw new Error('تعذّر حفظ التعاقد'); return r.data;
}
export async function decideReport(id: string, status: string, decision_reason: string) {
  const r = await supabase.from('market_reports').update({ status, decision_reason, updated_at: new Date().toISOString() }).eq('id', id).select().single(); if (r.error) throw new Error('تعذّر حفظ قرار البلاغ'); return r.data;
}
export async function decideConversationReport(id: string, status: string, decision_reason: string) {
  if (!['new', 'reviewing', 'resolved', 'rejected'].includes(status)) throw new Error('حالة البلاغ غير صالحة');
  if (['resolved', 'rejected'].includes(status) && !decision_reason.trim()) throw new Error('أضف سبب القرار');
  const r = await supabase.from('conversation_reports').update({ status, decision_reason, updated_at: new Date().toISOString() }).eq('id', id).select().single();
  if (r.error) throw new Error('تعذّر حفظ قرار بلاغ المحادثة');
  return r.data;
}
export async function createReport(offer_id: string, reason: string) { const r = await supabase.from('market_reports').insert({ offer_id, reason }).select().single(); if (r.error) throw new Error('تعذّر إرسال البلاغ؛ سجّل الدخول وتأكد من وصولك للعرض'); return r.data; }
export async function matchReasons(id: string) { const r = await supabase.rpc('admin_match_reasons', { _req: id }); if (r.error) throw new Error('تعذّر تحميل أسباب المطابقة'); return r.data as unknown as { office_id: string; name: string; eligible: boolean; reasons: string[] }[]; }
export function recordData(r: AdminRecord): Record<string, Json | undefined> { return r.data && typeof r.data === 'object' && !Array.isArray(r.data) ? r.data : {}; }
export async function periodMetrics(from:string,to:string){const r=await supabase.rpc('admin_period_metrics',{_from:new Date(from).toISOString(),_to:new Date(to).toISOString()});if(r.error)throw new Error('اختر فترة صحيحة لا تتجاوز سنة');return r.data as unknown as Record<string,number>;}
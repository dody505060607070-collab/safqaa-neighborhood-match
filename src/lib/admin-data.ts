import { supabase } from '@/integrations/supabase/client';
import { changedOnly, getState, setState } from './store';
import type { Tables } from '@/integrations/supabase/types';
export type AdminOffice = Tables<'office_profiles'>;
export async function loadAdminData() {
  const uid = getState().cloudUser; if (!uid || getState().role !== 'admin') return;
  const offices: AdminOffice[] = [];
  for (let from = 0; ; from += 200) { const r = await supabase.from('office_profiles').select('*').order('created_at').range(from, from + 199); if (r.error) throw new Error('تعذّر تحميل المكاتب'); offices.push(...r.data); if (r.data.length < 200) break; }
  const matches = await supabase.rpc('admin_request_matches');
  if (matches.error) throw new Error('تعذّر تحميل توزيع الطلبات');
  if (uid === getState().cloudUser) setState((s) => changedOnly({ adminOffices: offices, adminMatches: matches.data ?? [] }, s));
}
export interface OfficeDetail {
  office: AdminOffice;
  profile: { manager?: string; email?: string; about?: string; address?: string; latitude?: number; longitude?: number };
  subscription_ends_at: string | null;
  entitlement: string;
  metrics: Record<'matched_requests' | 'offers' | 'clients' | 'messages' | 'profile_views' | 'profile_visitors' | 'office_sessions', number>;
  properties: import('./data').Property[];
}
export async function loadOfficeDetail(id: string): Promise<OfficeDetail | null> {
  const { data, error } = await supabase.rpc('admin_office_detail', { _office: id });
  if (error) throw new Error('تعذّر تحميل ملف المكتب');
  return data as unknown as OfficeDetail | null;
}
export async function updateOfficeStatus(id: string, status: string, note: string) {
  if (status !== 'approved' && !note.trim()) throw new Error('أضف ملاحظة توضح السبب');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('سجّل الدخول');
  const { error } = await supabase.from('office_profiles').update({ status, admin_note: note.trim() || null }).eq('user_id', id);
  if (error) throw new Error('تعذّر تحديث حالة المكتب');
  const logged = await supabase.from('audit_log').insert({ actor: auth.user.id, action: 'office_status', detail: { office: id, status, note } });
  if (logged.error) throw new Error('حُفظ القرار، لكن تعذّر تسجيل الإجراء');
  await loadAdminData();
}
export interface PublicOffice { id: string; name: string; city: string; verified: boolean; since: string; coverage: { city: string; districts: string[] | 'all' }[]; types: string[]; purposes: string[]; about: string; address: string; latitude?: number; longitude?: number }
export async function loadPublicOffice(id: string): Promise<PublicOffice | null> {
  const { data, error } = await supabase.rpc('public_office_profile', { _office: id });
  if (error) throw new Error('تعذّر تحميل المكتب');
  return data as unknown as PublicOffice | null;
}

export interface AdminUser { id: string; phone: string | null; office_phone?: string | null; email: string | null; name: string; saved_role: string; roles: string[] | null; requests: number; office_status: string | null; office_name: string | null; office_city?: string | null; suspended?: boolean; kind?: AdminUserKind; created_at: string; last_sign_in_at: string | null }
export type AdminUserKind = 'client' | 'office' | 'staff';
export interface AdminUsersPage { total: number; today: number; counts?: Record<AdminUserKind, number>; rows: AdminUser[] }
/** Staff-only list; `kind` separates property seekers, offices and the admin team. */
export async function loadAdminUsers(q: string, offset: number, kind: AdminUserKind | '' = '', limit = 50) {
  const { data, error } = await supabase.rpc('admin_users_by_kind', { _kind: kind, _q: q, _limit: limit, _offset: offset });
  if (error) throw new Error('تعذّر تحميل المستخدمين');
  return data as unknown as AdminUsersPage;
}
const MAKE_ERR: Record<string, string> = { 'staff account': 'هذا حساب إداري ولا يمكن تحويله إلى مكتب', 'already office': 'هذا الحساب مكتب بالفعل', 'invalid name': 'اكتب اسم المكتب (حرفان على الأقل)', 'invalid city': 'اختر مدينة المكتب', 'invalid phone': 'رقم واتساب غير صالح', 'user not found': 'الحساب غير موجود' };
export async function makeOffice(user: string, name: string, city: string, phone: string, approve: boolean) {
  const { error } = await supabase.rpc('admin_make_office', { _user: user, _name: name, _city: city, _phone: phone, _approve: approve });
  if (error) throw new Error(Object.entries(MAKE_ERR).find(([k]) => error.message.includes(k))?.[1] ?? 'تعذّر تحويل الحساب');
  await loadAdminData();
}

/** Staff-only: switch an office (or someone who chose "office") back to a property seeker. */
export async function makeClient(user: string) {
  const { error } = await supabase.rpc('admin_make_client', { _user: user });
  if (error) throw new Error(error.message.includes('staff account') ? 'هذا حساب إداري ولا يمكن تحويله' : 'تعذّر تحويل الحساب');
  await loadAdminData();
}
export interface AdminUserDetail {
  id: string; phone: string | null; email: string | null; name: string; saved_role: string; roles: string[]; suspended: boolean;
  created_at: string; last_sign_in_at: string | null;
  office: { name: string; status: string; city: string; phone: string; created_at: string; approved_at: string | null } | null;
  requests: { id: string; city: string; type: string; purpose: string; districts: string[]; status: string; created_at: string; min?: number; max?: number; period?: string }[];
  offers_received: number; offers_sent: number; tickets: number;
}
export async function loadUserDetail(id: string) {
  const { data, error } = await supabase.rpc('admin_user_detail', { _user: id });
  if (error) throw new Error('تعذّر تحميل ملف الحساب');
  return data as unknown as AdminUserDetail | null;
}

/** Staff-only: removes a request with its offers and chat (audited server-side). */
export async function deleteRequest(id: string) {
  const { error } = await supabase.rpc('admin_delete_request', { _id: id });
  if (error) throw new Error('تعذّر حذف الطلب');
  setState((s) => ({ requests: s.requests.filter((r) => r.id !== id), offers: s.offers.filter((o) => o.requestId !== id) }));
}
/** Staff-only: replace an office's service cities (whole cities, every neighbourhood). */
export async function updateOfficeCoverage(id: string, cities: string[]) {
  if (!cities.length) throw new Error('اختر مدينة واحدة على الأقل');
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error('سجّل الدخول');
  const coverage = cities.map((city) => ({ city, districts: 'all' }));
  const { error } = await supabase.from('office_profiles').update({ coverage }).eq('user_id', id);
  if (error) throw new Error('تعذّر حفظ نطاق الخدمة');
  await supabase.from('audit_log').insert({ actor: auth.user.id, action: 'office_coverage', detail: { office: id, cities } });
}

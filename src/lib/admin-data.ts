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

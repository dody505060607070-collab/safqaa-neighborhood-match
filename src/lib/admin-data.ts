import { supabase } from '@/integrations/supabase/client';
import { getState, setState } from './store';
import type { Tables } from '@/integrations/supabase/types';
export type AdminOffice = Tables<'office_profiles'>;
export async function loadAdminData() {
  const uid = getState().cloudUser; if (!uid || getState().role !== 'admin') return;
  const offices: AdminOffice[] = [];
  for (let from = 0; ; from += 200) { const r = await supabase.from('office_profiles').select('*').order('created_at').range(from, from + 199); if (r.error) throw new Error('تعذّر تحميل المكاتب'); offices.push(...r.data); if (r.data.length < 200) break; }
  const matches = await supabase.rpc('admin_request_matches');
  if (matches.error) throw new Error('تعذّر تحميل توزيع الطلبات');
  if (uid === getState().cloudUser) setState(() => ({ adminOffices: offices, adminMatches: matches.data ?? [] }));
}
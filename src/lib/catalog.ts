import { supabase } from '@/integrations/supabase/client';
import { getState, setState } from './store';
import { validateCatalogOption, type CatalogOption } from './catalog-rules';
let started = false;
export async function loadCatalog() {
  const { data, error } = await supabase.from('request_catalog_options').select('*').order('id');
  if (error) throw new Error('تعذّر تحميل خيارات الطلبات');
  setState(() => ({ catalogOptions: (data ?? []) as CatalogOption[] }));
}
export function startCatalog() {
  if (started) return; started = true;
  void loadCatalog().catch(() => {});
  window.addEventListener('focus', () => void loadCatalog().catch(() => {}));
  setInterval(() => void loadCatalog().catch(() => {}), 60000);
}
export async function saveCatalogOption(input: CatalogOption) {
  if (!getState().cloudUser) throw new Error('سجّل الدخول بحساب إداري حقيقي');
  const option = validateCatalogOption(input);
  const { error } = await supabase.from('request_catalog_options').upsert({ ...option, updated_at: new Date().toISOString() });
  if (error) throw new Error('تعذّر حفظ الخيار؛ تحقق من صلاحية الإدارة');
  await loadCatalog();
}
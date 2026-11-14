import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Plus, Power, Pencil, Save } from 'lucide-react';
import { AdminShell } from '@/components/safqa/admin';
import { Btn, Field, Segmented } from '@/components/safqa/ui';
import { DEFAULT_OPTIONS } from '@/lib/data';
import { REGIONS } from '@/lib/regions';
import { mergeOptions, type CatalogOption } from '@/lib/catalog-rules';
import { refreshCatalog, saveRequestOption, useApp } from '@/lib/store';
import { seo } from '@/lib/seo';
import { searchText } from '@/lib/admin-rules';
export const Route = createFileRoute('/admin/catalog')({ head: () => seo('خيارات الطلبات', 'إدارة أنواع العقار والمميزات والمدن والأحياء.'), component: Catalog });
const blank = (kind: CatalogOption['kind']): CatalogOption => ({ id: '', kind, label_ar: '', label_en: '', label_ur: '', parent: '', active: true });
function Catalog() {
  const app = useApp();
  const [kind, setKind] = useState<CatalogOption['kind']>('type');
  const [q, setQ] = useState(''); const [parent, setParent] = useState('الرياض');
  const [edit, setEdit] = useState<CatalogOption | null>(null);
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  useEffect(() => { void refreshCatalog().catch(e => setError(e.message)); }, []);
  const defaults = kind === 'city' ? Object.keys(REGIONS[parent] ?? {}).map(label_ar => ({ ...blank(kind), id: `city:${parent}:${label_ar}`, label_ar, parent })) : kind === 'district' ? [...new Set(Object.values(REGIONS).flatMap(cs => cs[parent] ?? []))].map(label_ar => ({ ...blank(kind), id: `district:${parent}:${label_ar}`, label_ar, parent })) : DEFAULT_OPTIONS;
  const rows = mergeOptions(defaults, app.catalogOptions ?? [], kind, true).filter(x => (!['city','district'].includes(kind) || x.parent === parent) && searchText([x.label_ar,x.label_en,x.label_ur], q));
  const save = async (row: CatalogOption) => {
    setBusy(true); setError('');
    try { await saveRequestOption(row); setEdit(null); } catch(e) { setError(e instanceof Error ? e.message : 'تعذّر الحفظ'); } finally { setBusy(false); }
  };
  return <AdminShell title="خيارات الطلبات" actions={<Btn className="w-auto" onClick={() => setEdit({ ...blank(kind), parent: ['city','district'].includes(kind) ? parent : '', id: `${kind}_${crypto.randomUUID()}` })}><Plus className="size-4" />إضافة</Btn>}>
    <Segmented value={kind} onChange={v => { setKind(v); setEdit(null); setQ(''); setParent(v === 'district' ? 'الرياض' : 'الرياض'); }} options={[{ id: 'type', label: 'أنواع العقار' }, { id: 'feature', label: 'المميزات' }, { id: 'city', label: 'المدن' }, { id: 'district', label: 'الأحياء' }]} />
    <div className="flex flex-wrap gap-3">
      {kind === 'city' && <label>المنطقة<select aria-label="المنطقة" className="ms-3 h-11 rounded-lg border bg-card px-3" value={parent} onChange={e => setParent(e.target.value)}>{Object.keys(REGIONS).map(r => <option key={r}>{r}</option>)}</select></label>}
      {kind === 'district' && <Field label="المدينة" value={parent} onChange={e => setParent(e.target.value)} />}
      <Field label="بحث الخيارات" value={q} onChange={e => setQ(e.target.value)} />
    </div>
    {edit && <form className="grid gap-4 border-y py-5 md:grid-cols-3" onSubmit={e => { e.preventDefault(); void save(edit); }}>
      <Field label="الاسم بالعربية" required value={edit.label_ar} maxLength={100} onChange={e => setEdit({ ...edit, label_ar: e.target.value })} />
      <Field label="الاسم بالإنجليزية" value={edit.label_en} maxLength={100} onChange={e => setEdit({ ...edit, label_en: e.target.value })} />
      <Field label="الاسم بالأردو" value={edit.label_ur} maxLength={100} onChange={e => setEdit({ ...edit, label_ur: e.target.value })} />
      <Btn loading={busy} type="submit"><Save className="size-4" />حفظ</Btn><Btn type="button" variant="outline" onClick={() => setEdit(null)}>إغلاق</Btn>
    </form>}
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <div className="divide-y border-y">{rows.map(row => <div key={row.id} className="flex items-center gap-3 py-3"><span className="flex-1 font-medium">{row.label_ar}</span><span className="text-xs text-muted-foreground">{row.active ? 'نشط' : 'غير نشط'}</span><Btn variant="ghost" className="size-10 w-10 px-0" aria-label={`تعديل ${row.label_ar}`} onClick={() => setEdit(row)}><Pencil className="size-4" /></Btn><Btn variant="outline" loading={busy} className="size-10 w-10 px-0" aria-label={`${row.active ? 'إيقاف' : 'تفعيل'} ${row.label_ar}`} onClick={() => void save({ ...row, active: !row.active })}><Power className="size-4" /></Btn></div>)}</div>
  </AdminShell>;
}
import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Building2, Phone, Mail, MapPin, Users, Eye, Inbox, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Attachments } from '@/components/safqa/attachments';
import { AdminShell } from '@/components/safqa/admin';
import { Btn, Card, Initials, LinkBtn, Pill, Row, TextArea } from '@/components/safqa/ui';
import { contactUserInApp, getAttachmentUrl, loadOfficeDetail, updateOfficeCoverage, updateOfficeStatus } from '@/lib/store';
import { SERVICE_CITIES } from '@/lib/service-area';
import { SubscriptionGrant } from '@/components/safqa/subscription-grant';
import { dateAr } from '@/lib/format';
import { trialEnd } from '@/lib/matching';
import { toE164 } from '@/lib/phone';
import { seo } from '@/lib/seo';
import { useT } from '@/lib/prefs';
import { typeLabel } from '@/lib/data';
import { OfficeHistory } from '@/components/safqa/office-history';

export const Route = createFileRoute('/admin/offices/$id')({ head: () => seo('ملف المكتب العقاري', 'بيانات المكتب ونشاطه واشتراكه ومراجعة اعتماده.'), component: Review });
const states: Record<string, string> = { approved: 'معتمد', pending: 'قيد المراجعة', needs_info: 'بحاجة لاستكمال', rejected: 'مرفوض', suspended: 'موقوف' };
function Review() {
  const { id } = Route.useParams();
  const t = useT();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);
  const send = async () => {
    if (sending || msg.trim().length < 2) return;
    setSending(true);
    try { await contactUserInApp(id, t('رسالة من فريق صفقة'), msg.trim()); setMsg(''); toast.success(t('أُرسلت الرسالة إلى مركز المساعدة لدى المكتب')); }
    catch (e) { toast.error(e instanceof Error ? e.message : t('تعذّر إرسال الرسالة')); }
    finally { setSending(false); }
  };
  const detail = useQuery({ queryKey: ['admin-office-detail', id], queryFn: () => loadOfficeDetail(id), retry: false });
  const act = async (status: string) => {
    if (busy) return;
    setBusy(true);
    try { await updateOfficeStatus(id, status, note); await detail.refetch(); toast.success(t('حُفظ القرار')); }
    catch (e) { toast.error(e instanceof Error ? e.message : t('تعذّر التحديث')); }
    finally { setBusy(false); }
  };
  const d = detail.data;
  if (!d) return <AdminShell title={t('ملف المكتب')}><div className="py-12 text-center">{detail.isPending ? t('جارٍ التحميل…') : detail.isError ? t('تعذّر تحميل ملف المكتب') : t('المكتب غير موجود')}<div className="mt-4"><LinkBtn to="/admin/office-accounts" variant="outline">{t('حسابات المكاتب')}</LinkBtn></div></div></AdminShell>;
  const o = d.office;
  const phone = toE164(o.phone);
  const end = d.subscription_ends_at ?? (o.approved_at ? trialEnd(o.approved_at) : null);
  const days = end ? Math.max(0, Math.ceil((new Date(end).getTime() - Date.now()) / 86400000)) : 0;
  const coverage = o.coverage as unknown as { city: string; districts: string[] | 'all' }[];
  const hasMap = typeof d.profile.latitude === 'number' && typeof d.profile.longitude === 'number';
  const mapQuery = hasMap ? `${d.profile.latitude},${d.profile.longitude}` : '';
  const stats = [ [Eye, 'زيارات الملف', d.metrics.profile_views], [Users, 'زوار الملف', d.metrics.profile_visitors], [Building2, 'جلسات المكتب', d.metrics.office_sessions], [Inbox, 'طلبات مطابقة', d.metrics.matched_requests], [MessageCircle, 'عملاء المحادثات', d.metrics.clients], [Inbox, 'عروض مرسلة', d.metrics.offers] ] as const;
  return <AdminShell title={o.name || t('ملف المكتب')}>
    <div className="flex flex-wrap items-center gap-4 border-b pb-5"><OfficeLogo path={(o.docs as Record<string, string>)["logo"] ?? (o.docs as Record<string, string>)["photo"]} name={o.name} /><div className="min-w-0 flex-1"><h1 className="text-2xl font-bold">{o.name}</h1><p className="text-muted-foreground">{o.city} · {t(d.profile.manager || 'المسؤول غير محدد')}</p></div><Pill tone={o.status === 'approved' ? 'success' : 'gold'}>{t(states[o.status] ?? o.status)}</Pill><LinkBtn to="/admin/office-accounts" variant="outline">{t('حسابات المكاتب')}</LinkBtn></div>
    <section className="space-y-3 rounded-[26px] border border-gold/40 p-5"><h2 className="text-lg font-bold">{t('١ — قرار الاعتماد')}</h2><p className="text-sm text-muted-foreground">{t('عند الاعتماد يصل للمكتب إشعار في التطبيق ورسالة واتساب بأن مكتبه اعتُمد. عند الرفض أو طلب الاستكمال تُرسل له ملاحظتك.')}</p>{o.admin_note && <p className="text-sm">{t('آخر ملاحظة')}: <span data-user-content>{o.admin_note}</span></p>}<TextArea label={t('ملاحظة القرار (مطلوبة عند الرفض أو طلب الاستكمال)')} value={note} onChange={e => setNote(e.target.value)} /><div className="grid gap-2 sm:grid-cols-4"><Btn disabled={busy} onClick={() => void act('approved')}>{t('اعتماد')}</Btn><Btn disabled={busy} variant="outline" onClick={() => void act('needs_info')}>{t('طلب استكمال')}</Btn><Btn disabled={busy} variant="danger" onClick={() => void act('rejected')}>{t('رفض')}</Btn><Btn disabled={busy} variant="ghost" onClick={() => void act('suspended')}>{t('إيقاف')}</Btn></div></section>
    <section className="space-y-3 rounded-[26px] border border-gold/40 p-5"><h2 className="text-lg font-bold">{t('٢ — مدة الاشتراك')}</h2><p className="text-sm text-muted-foreground">{t('بعد الاعتماد حدّد المدة؛ تظهر للمكتب في حسابه وتصله طلبات نطاقه حتى نهايتها.')}</p><SubscriptionGrant officeId={id} officeName={o.name} onDone={() => void detail.refetch()} /></section>
    <CoverageEditor id={id} current={coverage.map(c => c.city)} onDone={() => void detail.refetch()} />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{stats.map(([Icon, label, count]) => <Card key={label}><Icon className="mb-2 size-5 text-primary" /><p className="text-sm text-muted-foreground">{t(label)}</p><p className="text-3xl font-bold">{count}</p></Card>)}</div>
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-3"><h2 className="text-lg font-bold">{t('بيانات المنشأة')}</h2><Row label={t(o.cr && !o.fal ? 'السجل التجاري' : 'رخصة فال')} value={(o.cr && !o.fal ? o.cr : o.fal) || '—'} /><Row label={t('المسؤول')} value={d.profile.manager || '—'} /><Row label={t('رقم واتساب لاستقبال الطلبات')} value={<span dir="ltr">{phone || '—'}</span>} /><Row label={t('موقع المكتب')} value={d.profile.latitude != null && d.profile.longitude != null ? <a className="text-primary underline" dir="ltr" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${d.profile.latitude},${d.profile.longitude}`}>{d.profile.latitude}, {d.profile.longitude}</a> : '—'} /><p className="text-sm leading-relaxed">{d.profile.about || t('لم تُضف نبذة عن المكتب')}</p>
        <div className="flex flex-wrap gap-3">{phone && <><a className="inline-flex items-center gap-2 text-primary underline" href={`tel:${phone}`}><Phone className="size-4" />{t('اتصال')}</a><a className="inline-flex items-center gap-2 text-primary underline" href={`https://wa.me/${phone.slice(1)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" />{t('واتساب')}</a></>}{d.profile.email && <a href={`mailto:${d.profile.email}`} className="inline-flex items-center gap-2 text-primary underline"><Mail className="size-4" />{t('البريد الإلكتروني')}</a>}</div>
      </section>
      <section className="space-y-3"><h2 className="text-lg font-bold">{t('الاشتراك ونطاق الخدمة')}</h2><Row label={t('الحالة')} value={t(d.entitlement === 'active' ? 'اشتراك نشط' : d.entitlement === 'trial_active' ? 'تجربة مجانية نشطة' : 'لا يوجد اشتراك نشط')} /><Row label={t('ينتهي في')} value={end ? dateAr(end) : '—'} /><Row label={t('الأيام المتبقية')} value={days} /><Row label={t('النطاق')} value={coverage.map(c => `${c.city} (${c.districts === 'all' ? t('كل الأحياء') : c.districts.join('، ')})`).join(' • ') || '—'} /><Row label={t('الأنواع')} value={o.types.map(type => t(typeLabel(type as Parameters<typeof typeLabel>[0]))).join('، ') || t('كل الأنواع')} /><Row label={t('رسائل المحادثات')} value={d.metrics.messages} /></section>
    </div>
    <section className="space-y-3 border-t pt-5"><h2 className="flex items-center gap-2 text-lg font-bold"><MapPin className="size-5" />{t('موقع المكتب')}</h2><p className="text-sm text-muted-foreground">{d.profile.address || t('العنوان غير مضاف')}</p>{hasMap ? <><iframe title={t('موقع المكتب')} loading="lazy" referrerPolicy="no-referrer" src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`} className="h-64 w-full rounded-lg border" /><a className="text-primary underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}>{t('فتح الخريطة')}</a></> : <p className="text-sm text-muted-foreground">{t('الموقع غير مضاف')}</p>}</section>
    <section className="space-y-3 border-t pt-5"><h2 className="text-lg font-bold">{t('عقارات المكتب')}</h2>{d.properties.length ? <div className="grid gap-3 sm:grid-cols-2">{d.properties.map(p => <Card key={p.id}><h3 className="font-semibold">{p.title}</h3><Row label={t('المدينة')} value={p.city} /><Row label={t('السعر')} value={p.price} /><Pill>{t(p.available ? 'متاح' : 'غير متاح')}</Pill></Card>)}</div> : <p className="text-sm text-muted-foreground">{t('لا توجد عقارات مسجلة')}</p>}</section>
    <section className="space-y-3 border-t pt-5"><h2 className="flex items-center gap-2 text-lg font-bold"><MessageCircle className="size-5" />{t('التواصل مع المكتب')}</h2><p className="text-sm text-muted-foreground">{t('رقم الجوال')}: <span dir="ltr" data-no-translate>{phone || '—'}</span></p><TextArea label={t('رسالة داخل التطبيق')} value={msg} onChange={e => setMsg(e.target.value)} /><div className="flex flex-wrap gap-2"><Btn className="h-11 w-auto px-6" loading={sending} disabled={msg.trim().length < 2} onClick={() => void send()}>{t('إرسال داخل التطبيق')}</Btn>{phone && <a className="inline-flex h-11 items-center gap-2 rounded-full border px-6 text-sm" href={`https://wa.me/${phone.slice(1)}${msg.trim() ? `?text=${encodeURIComponent(msg.trim())}` : ''}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" />{t('فتح واتساب')}</a>}</div></section>
    <section className="space-y-3 border-t pt-5"><h2 className="text-lg font-bold">{t('مستندات المكتب')}</h2><Attachments paths={Object.values(o.docs as Record<string, string>).filter(path => path.includes('/'))} /></section>
    <OfficeHistory id={id}/>
  </AdminShell>;
}

/** Office logo/photo from its private upload (short-lived link), falling back to initials. */
function OfficeLogo({ path, name }: { path?: string | undefined; name: string }) {
  const url = useQuery({ queryKey: ['office-logo', path], queryFn: () => getAttachmentUrl(path!), enabled: !!path?.includes('/'), staleTime: 50_000, retry: false });
  return url.data ? <img src={url.data} alt={name} className="size-[72px] rounded-full border border-gold/40 object-cover" /> : <Initials name={name} size={72} />;
}
/** Staff can widen or narrow the cities an office receives requests from. */
function CoverageEditor({ id, current, onDone }: { id: string; current: string[]; onDone: () => void }) {
  const t = useT();
  const [cities, setCities] = useState<string[]>(current);
  const [busy, setBusy] = useState(false);
  const extra = current.filter(c => !(SERVICE_CITIES as readonly string[]).includes(c));
  const save = async () => {
    setBusy(true);
    try { await updateOfficeCoverage(id, cities); toast.success(t('حُفظ نطاق الخدمة')); onDone(); }
    catch (e) { toast.error(e instanceof Error ? e.message : t('تعذّر الحفظ')); }
    finally { setBusy(false); }
  };
  return <section className="space-y-3 rounded-[26px] border border-gold/40 p-5"><h2 className="text-lg font-bold">{t('٣ — نطاق الخدمة')}</h2><p className="text-sm text-muted-foreground">{t('تصل للمكتب كل الطلبات الجديدة في المناطق المختارة.')}</p>
    <div className="flex flex-wrap gap-2">{[...SERVICE_CITIES, ...extra].map(c => <button key={c} type="button" aria-pressed={cities.includes(c)} onClick={() => setCities(cities.includes(c) ? cities.filter(x => x !== c) : [...cities, c])} className={`h-11 rounded-full border px-5 text-sm ${cities.includes(c) ? 'border-gold bg-accent font-bold' : 'hover:border-gold/50'}`}>{t(c)}</button>)}</div>
    {extra.length > 0 && <p className="text-xs text-muted-foreground">{t('مناطق قديمة خارج نطاق صفقة الحالي؛ ألغِ اختيارها واختر الرياض أو القصيم.')}</p>}
    <Btn className="h-11 w-auto px-6" loading={busy} disabled={!cities.length} onClick={() => void save()}>{t('حفظ النطاق')}</Btn></section>;
}

import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Building2, Phone, Mail, MapPin, Users, Eye, Inbox, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Attachments } from '@/components/safqa/attachments';
import { AdminShell } from '@/components/safqa/admin';
import { Btn, Card, Initials, LinkBtn, Pill, Row, TextArea } from '@/components/safqa/ui';
import { contactUserInApp, loadOfficeDetail, updateOfficeStatus } from '@/lib/store';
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
    <div className="flex flex-wrap items-center gap-4 border-b pb-5"><Initials name={o.name} size={72} /><div className="min-w-0 flex-1"><h1 className="text-2xl font-bold">{o.name}</h1><p className="text-muted-foreground">{o.city} · {t(d.profile.manager || 'المسؤول غير محدد')}</p></div><Pill tone={o.status === 'approved' ? 'success' : 'gold'}>{t(states[o.status] ?? o.status)}</Pill><LinkBtn to="/admin/office-accounts" variant="outline">{t('حسابات المكاتب')}</LinkBtn></div>
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{stats.map(([Icon, label, count]) => <Card key={label}><Icon className="mb-2 size-5 text-primary" /><p className="text-sm text-muted-foreground">{t(label)}</p><p className="text-3xl font-bold">{count}</p></Card>)}</div>
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="space-y-3"><h2 className="text-lg font-bold">{t('بيانات المنشأة')}</h2><Row label={t('رخصة فال')} value={o.fal || '—'} /><Row label={t('المسؤول')} value={d.profile.manager || '—'} /><Row label={t('رقم واتساب لاستقبال الطلبات')} value={<span dir="ltr">{phone || '—'}</span>} /><Row label={t('موقع المكتب')} value={d.profile.latitude != null && d.profile.longitude != null ? <a className="text-primary underline" dir="ltr" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${d.profile.latitude},${d.profile.longitude}`}>{d.profile.latitude}, {d.profile.longitude}</a> : '—'} /><p className="text-sm leading-relaxed">{d.profile.about || t('لم تُضف نبذة عن المكتب')}</p>
        <div className="flex flex-wrap gap-3">{phone && <><a className="inline-flex items-center gap-2 text-primary underline" href={`tel:${phone}`}><Phone className="size-4" />{t('اتصال')}</a><a className="inline-flex items-center gap-2 text-primary underline" href={`https://wa.me/${phone.slice(1)}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" />{t('واتساب')}</a></>}{d.profile.email && <a href={`mailto:${d.profile.email}`} className="inline-flex items-center gap-2 text-primary underline"><Mail className="size-4" />{t('البريد الإلكتروني')}</a>}</div>
      </section>
      <section className="space-y-3"><h2 className="text-lg font-bold">{t('الاشتراك ونطاق الخدمة')}</h2><Row label={t('الحالة')} value={t(d.entitlement === 'active' ? 'اشتراك نشط' : d.entitlement === 'trial_active' ? 'تجربة مجانية نشطة' : 'لا يوجد اشتراك نشط')} /><Row label={t('ينتهي في')} value={end ? dateAr(end) : '—'} /><Row label={t('الأيام المتبقية')} value={days} /><Row label={t('النطاق')} value={coverage.map(c => `${c.city} (${c.districts === 'all' ? t('كل الأحياء') : c.districts.join('، ')})`).join(' • ') || '—'} /><Row label={t('الأنواع')} value={o.types.map(type => t(typeLabel(type as Parameters<typeof typeLabel>[0]))).join('، ') || t('كل الأنواع')} /><Row label={t('رسائل المحادثات')} value={d.metrics.messages} /></section>
    </div>
    <section className="space-y-3 border-t pt-5"><h2 className="flex items-center gap-2 text-lg font-bold"><MapPin className="size-5" />{t('موقع المكتب')}</h2><p className="text-sm text-muted-foreground">{d.profile.address || t('العنوان غير مضاف')}</p>{hasMap ? <><iframe title={t('موقع المكتب')} loading="lazy" referrerPolicy="no-referrer" src={`https://www.google.com/maps?q=${encodeURIComponent(mapQuery)}&output=embed`} className="h-64 w-full rounded-lg border" /><a className="text-primary underline" target="_blank" rel="noopener noreferrer" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}>{t('فتح الخريطة')}</a></> : <p className="text-sm text-muted-foreground">{t('الموقع غير مضاف')}</p>}</section>
    <section className="space-y-3 border-t pt-5"><h2 className="text-lg font-bold">{t('عقارات المكتب')}</h2>{d.properties.length ? <div className="grid gap-3 sm:grid-cols-2">{d.properties.map(p => <Card key={p.id}><h3 className="font-semibold">{p.title}</h3><Row label={t('المدينة')} value={p.city} /><Row label={t('السعر')} value={p.price} /><Pill>{t(p.available ? 'متاح' : 'غير متاح')}</Pill></Card>)}</div> : <p className="text-sm text-muted-foreground">{t('لا توجد عقارات مسجلة')}</p>}</section>
    <section className="space-y-3 border-t pt-5"><h2 className="flex items-center gap-2 text-lg font-bold"><MessageCircle className="size-5" />{t('التواصل مع المكتب')}</h2><p className="text-sm text-muted-foreground">{t('رقم الدخول')}: <span dir="ltr" data-no-translate>{d.profile.phone || phone || '—'}</span></p><TextArea label={t('رسالة داخل التطبيق')} value={msg} onChange={e => setMsg(e.target.value)} /><div className="flex flex-wrap gap-2"><Btn className="h-11 w-auto px-6" loading={sending} disabled={msg.trim().length < 2} onClick={() => void send()}>{t('إرسال داخل التطبيق')}</Btn>{phone && <a className="inline-flex h-11 items-center gap-2 rounded-full border px-6 text-sm" href={`https://wa.me/${phone.slice(1)}${msg.trim() ? `?text=${encodeURIComponent(msg.trim())}` : ''}`} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" />{t('فتح واتساب')}</a>}</div></section>
    <section className="space-y-3 border-t pt-5"><h2 className="text-lg font-bold">{t('مستندات المكتب')}</h2><Attachments paths={Object.values(o.docs as Record<string, string>).filter(path => path.includes('/'))} /></section>
    <section className="space-y-3 border-t pt-5"><h2 className="text-lg font-bold">{t('مراجعة المكتب')}</h2>{o.admin_note && <p className="text-sm">{o.admin_note}</p>}<TextArea label={t('ملاحظة القرار')} value={note} onChange={e => setNote(e.target.value)} /><div className="grid gap-2 sm:grid-cols-4"><Btn disabled={busy} onClick={() => void act('approved')}>{t('اعتماد')}</Btn><Btn disabled={busy} variant="outline" onClick={() => void act('needs_info')}>{t('طلب استكمال')}</Btn><Btn disabled={busy} variant="danger" onClick={() => void act('rejected')}>{t('رفض')}</Btn><Btn disabled={busy} variant="ghost" onClick={() => void act('suspended')}>{t('إيقاف')}</Btn></div></section>
    <section className="space-y-3 border-t pt-5"><h2 className="text-lg font-bold">{t('تحديد مدة المكتب')}</h2><p className="text-sm text-muted-foreground">{t('بعد الاعتماد حدّد المدة؛ تظهر للمكتب في حسابه وتصله طلبات مناطقه حتى نهايتها.')}</p><SubscriptionGrant officeId={id} officeName={o.name} onDone={() => void detail.refetch()} /></section>
    <OfficeHistory id={id}/>
  </AdminShell>;
}

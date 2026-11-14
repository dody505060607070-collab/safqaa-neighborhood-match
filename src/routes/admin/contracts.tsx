import { createFileRoute } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminShell, Stat } from '@/components/safqa/admin';
import { Btn, Field } from '@/components/safqa/ui';
import { Attachments } from '@/components/safqa/attachments';
import { SubscriptionGrant } from '@/components/safqa/subscription-grant';
import { useApp, loadAdminOperations, updateContract, uploadPrivateAttachment } from '@/lib/store';
import { searchText } from '@/lib/admin-rules';
import { dateAr } from '@/lib/format';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/admin/contracts')({ head: () => seo('طلبات الاشتراك', 'طلبات المكاتب، وإدخال الأيام المجانية والمدفوعة والمبلغ ثم إضافتها للاشتراكات.'), component: Contracts });
const field = 'h-11 rounded-lg border bg-card px-3';
const STATUS = [['new', 'جديد'], ['contacted', 'تم التواصل'], ['contracted', 'تم الاشتراك'], ['rejected', 'مرفوض']] as const;

function Contracts() {
  const app = useApp();
  const ops = useQuery({ queryKey: ['admin-operations'], queryFn: loadAdminOperations, enabled: !!app.cloudUser });
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const rows = (ops.data?.contracts ?? []).filter((c) => searchText([c.company, c.contact_name, c.city, c.phone], q));
  const subs = ops.data?.subscriptions ?? [];
  const plans = (ops.data?.plans ?? []).filter((p) => p.active).map((p) => ({ id: p.id, name: p.name }));
  const save = async (id: string, patch: Parameters<typeof updateContract>[1]) => { setBusy(true); try { await updateContract(id, patch); await ops.refetch(); toast.success('حُفظ'); } catch (e) { toast.error(e instanceof Error ? e.message : 'تعذّر'); } finally { setBusy(false); } };
  return (
    <AdminShell title="طلبات الاشتراك" subtitle="بعد أن يرسل المكتب طلبه: حدد الأيام المجانية والمدفوعة والمبلغ، فيُضاف تلقائيًا إلى الاشتراكات.">
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat featured label="طلبات جديدة" value={rows.filter((c) => c.status === 'new').length} />
        <Stat label="بانتظار تحديد الاشتراك" value={rows.filter((c) => c.status !== 'contracted' && c.status !== 'rejected').length} />
        <Stat label="تحولت إلى اشتراك" value={rows.filter((c) => c.status === 'contracted').length} />
      </div>
      <Field label="بحث" value={q} onChange={(e) => setQ(e.target.value)} />
      {ops.isError && <p role="alert" className="text-destructive">تعذّر تحميل الطلبات</p>}
      {!ops.isLoading && rows.length === 0 && <p className="text-sm text-muted-foreground">لا توجد طلبات اشتراك بعد.</p>}
      <div className="divide-y">{rows.map((c) => {
        const linked = subs.filter((s) => s.contract_id === c.id);
        return <article key={c.id} className="space-y-4 py-5">
          <div className="flex flex-wrap items-center gap-4">
            <h2 className="text-lg font-bold" data-user-content>{c.company}</h2>
            <span data-user-content>{c.contact_name} · {c.city}</span>
            <a href={`tel:${c.phone}`} dir="ltr" className="text-primary">{c.phone}</a>
            <span className="text-xs text-muted-foreground">{dateAr(c.created_at)}</span>
          </div>
          {c.notes && <p data-user-content className="text-sm text-muted-foreground">{c.notes}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <select disabled={busy} aria-label={`حالة ${c.company}`} className={field} value={c.status} onChange={(e) => void save(c.id, { status: e.target.value })}>{STATUS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
            <label className="text-sm">المتابعة التالية<input disabled={busy} aria-label={`متابعة ${c.company}`} className={field + ' ms-2'} type="datetime-local" defaultValue={c.follow_up_at?.slice(0, 16) ?? ''} onBlur={(e) => { const next = e.target.value ? new Date(e.target.value).toISOString() : null; if (next !== c.follow_up_at) void save(c.id, { follow_up_at: next }); }} /></label>
            <label className="text-sm">نسخة العقد<input disabled={busy} aria-label={`عقد ${c.company}`} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="ms-2" onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; try { const path = await uploadPrivateAttachment(f); await save(c.id, { attachment_paths: [...c.attachment_paths, path] }); } catch (er) { toast.error(er instanceof Error ? er.message : 'تعذّر'); } }} /></label>
            {c.status !== 'rejected' && <Btn variant={open === c.id ? 'primary' : 'outline'} className="h-11 w-auto px-4" onClick={() => setOpen(open === c.id ? null : c.id)}>{linked.length ? 'إضافة مدة أخرى' : 'تحديد الاشتراك'}</Btn>}
          </div>
          <Attachments paths={c.attachment_paths} />
          {linked.map((s) => <p key={s.id} className="rounded-lg border border-gold/30 px-4 py-3 text-sm">في الاشتراكات: <b>{s.free_days + s.paid_days} يوم</b> ({s.free_days} مجاني · {s.paid_days} مدفوع){s.amount_sar != null && <> · {Number(s.amount_sar).toLocaleString('en-US')} ريال</>} · حتى {dateAr(s.ends_at)}</p>)}
          {open === c.id && <SubscriptionGrant contractId={c.id} officeId={c.user_id ?? undefined} plans={plans} onDone={() => { setOpen(null); void ops.refetch(); }} />}
        </article>;
      })}</div>
    </AdminShell>
  );
}

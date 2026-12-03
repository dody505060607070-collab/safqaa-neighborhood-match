import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminShell, Stat } from '@/components/safqa/admin';
import { Btn, Field } from '@/components/safqa/ui';
import { useApp, loadAdminOperations, decideReport, decideConversationReport } from '@/lib/store';
import { searchText } from '@/lib/admin-rules';
import { dateAr } from '@/lib/format';
import { seo } from '@/lib/seo';

export const Route = createFileRoute('/admin/operations')({ head: () => seo('البلاغات', 'بلاغات العروض والمحادثات وقرارات مراجعتها.'), component: Reports });
const STATUSES = [['new', 'جديد'], ['reviewing', 'قيد المراجعة'], ['resolved', 'تم الحل'], ['rejected', 'مرفوض']] as const;
function Reports() {
  const app = useApp(); const ops = useQuery({ queryKey: ['admin-operations'], queryFn: loadAdminOperations, enabled: !!app.cloudUser });
  const [q, setQ] = useState(''); const [reasons, setReasons] = useState<Record<string, string>>({});
  const reports = ops.data?.reports ?? [];
  const conversations = ops.data?.conversationReports ?? [];
  const rows = reports.filter((r) => searchText([r.id, r.reason, r.status], q));
  const conversationRows = conversations.filter((r) => searchText([r.id, r.request_id, r.reason, r.status], q));
  const all = [...reports, ...conversations];
  return <AdminShell title="البلاغات" subtitle="بلاغات العروض والرسائل والمحادثات وقرارك في كل بلاغ.">
    <div className="grid gap-3 sm:grid-cols-3"><Stat featured label="بلاغات جديدة" value={all.filter((r) => r.status === 'new').length} /><Stat label="قيد المراجعة" value={all.filter((r) => r.status === 'reviewing').length} /><Stat label="تم الحل" value={all.filter((r) => r.status === 'resolved').length} /></div>
    <Field label="بحث" value={q} onChange={(e) => setQ(e.target.value)} />
    {ops.isError && <p role="alert" className="text-destructive">تعذّر تحميل البلاغات</p>}
    <section aria-labelledby="conversation-reports-title" className="space-y-2">
      <h2 id="conversation-reports-title" className="text-lg font-bold">بلاغات المحادثات والرسائل</h2>
      {!ops.isLoading && conversationRows.length === 0 && <p className="text-sm text-muted-foreground">لا توجد بلاغات محادثات.</p>}
      <div className="divide-y">{conversationRows.map((r) => <article key={r.id} className="space-y-3 py-5">
        <div className="flex flex-wrap items-center gap-3"><b data-user-content>{r.reason}</b><span className="text-muted-foreground">{dateAr(r.created_at)}</span><span className="rounded-full bg-muted px-3 py-1 text-xs">{r.message_id ? 'بلاغ رسالة' : 'بلاغ محادثة'}</span><Link className="text-primary underline" to="/admin/requests" search={{ q: r.request_id }}>فتح الطلب <span className="ltr">{r.request_id}</span></Link></div>
        <p className="text-xs text-muted-foreground">المبلّغ: <span className="ltr">{r.reporter_id}</span> · المبلّغ عنه: <span className="ltr">{r.reported_user_id}</span>{r.message_id && <> · الرسالة: <span className="ltr">{r.message_id}</span></>}</p>
        <Field label="سبب القرار" value={reasons[r.id] ?? r.decision_reason} onChange={(e) => setReasons({ ...reasons, [r.id]: e.target.value })} />
        <div className="flex flex-wrap gap-2">{STATUSES.map(([status, label]) => <Btn key={status} className="h-10 w-auto" variant={r.status === status ? 'primary' : 'outline'} onClick={async () => { const reason = reasons[r.id] ?? r.decision_reason; if (['resolved', 'rejected'].includes(status) && !reason.trim()) { toast.error('أضف سبب القرار'); return; } try { await decideConversationReport(r.id, status, reason); await ops.refetch(); toast.success(status === 'resolved' || status === 'rejected' ? 'تم إغلاق البلاغ' : 'تم حفظ حالة البلاغ'); } catch (e) { toast.error(e instanceof Error ? e.message : 'تعذّر'); } }}>{label}</Btn>)}</div>
      </article>)}</div>
    </section>
    <section aria-labelledby="offer-reports-title" className="space-y-2 border-t pt-5">
      <h2 id="offer-reports-title" className="text-lg font-bold">بلاغات العروض</h2>
      {!ops.isLoading && rows.length === 0 && <p className="text-sm text-muted-foreground">لا توجد بلاغات عروض.</p>}
      <div className="divide-y">{rows.map((r) => <article key={r.id} className="space-y-3 py-5"><div className="flex flex-wrap gap-3"><b data-user-content>{r.reason}</b><span className="text-muted-foreground">{dateAr(r.created_at)}</span><Link className="text-primary underline" to="/offers/$id" params={{ id: r.offer_id }}>فتح موضوع البلاغ</Link></div><Field label="سبب القرار" value={reasons[r.id] ?? r.decision_reason} onChange={(e) => setReasons({ ...reasons, [r.id]: e.target.value })} /><div className="flex flex-wrap gap-2">{STATUSES.map(([status, label]) => <Btn key={status} className="h-10 w-auto" variant={r.status === status ? 'primary' : 'outline'} onClick={async () => { const reason = reasons[r.id] ?? r.decision_reason; if (['resolved', 'rejected'].includes(status) && !reason.trim()) { toast.error('أضف سبب القرار'); return; } try { await decideReport(r.id, status, reason); await ops.refetch(); } catch (e) { toast.error(e instanceof Error ? e.message : 'تعذّر'); } }}>{label}</Btn>)}</div></article>)}</div>
    </section>
  </AdminShell>;
}

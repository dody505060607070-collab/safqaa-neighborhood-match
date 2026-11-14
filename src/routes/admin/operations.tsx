import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { toast } from 'sonner';
import { AdminShell, Stat } from '@/components/safqa/admin';
import { Btn, Field } from '@/components/safqa/ui';
import { useApp, loadAdminOperations, decideReport } from '@/lib/store';
import { searchText } from '@/lib/admin-rules';
import { dateAr } from '@/lib/format';
import { seo } from '@/lib/seo';
export const Route = createFileRoute('/admin/operations')({ head: () => seo('البلاغات', 'البلاغات الواردة وقرارات مراجعتها.'), component: Reports });
function Reports() {
  const app = useApp(); const ops = useQuery({ queryKey: ['admin-operations'], queryFn: loadAdminOperations, enabled: !!app.cloudUser });
  const [q, setQ] = useState(''); const [reasons, setReasons] = useState<Record<string, string>>({});
  const reports = ops.data?.reports ?? [];
  const rows = reports.filter((r) => searchText([r.id, r.reason, r.status], q));
  return <AdminShell title="البلاغات" subtitle="البلاغات الواردة من المستخدمين وقرارك في كل بلاغ.">
    <div className="grid gap-3 sm:grid-cols-3"><Stat featured label="بلاغات جديدة" value={reports.filter((r) => r.status === 'new').length} /><Stat label="قيد المراجعة" value={reports.filter((r) => r.status === 'reviewing').length} /><Stat label="تم الحل" value={reports.filter((r) => r.status === 'resolved').length} /></div>
    <Field label="بحث" value={q} onChange={(e) => setQ(e.target.value)} />
    {ops.isError && <p role="alert" className="text-destructive">تعذّر تحميل البلاغات</p>}
    {!ops.isLoading && rows.length === 0 && <p className="text-sm text-muted-foreground">لا توجد بلاغات.</p>}
    <div className="divide-y">{rows.map((r) => <article key={r.id} className="space-y-3 py-5"><div className="flex flex-wrap gap-3"><b data-user-content>{r.reason}</b><span className="text-muted-foreground">{dateAr(r.created_at)}</span><Link className="text-primary underline" to="/offers/$id" params={{ id: r.offer_id }}>فتح موضوع البلاغ</Link></div><Field label="سبب القرار" value={reasons[r.id] ?? r.decision_reason} onChange={(e) => setReasons({ ...reasons, [r.id]: e.target.value })} /><div className="flex flex-wrap gap-2">{[['new', 'جديد'], ['reviewing', 'قيد المراجعة'], ['resolved', 'تم الحل'], ['rejected', 'مرفوض']].map(([status, label]) => <Btn key={status} className="h-10 w-auto" variant={r.status === status ? 'primary' : 'outline'} onClick={async () => { const reason = reasons[r.id] ?? r.decision_reason; if (['resolved', 'rejected'].includes(status ?? '') && !reason.trim()) { toast.error('أضف سبب القرار'); return; } try { await decideReport(r.id, status ?? 'new', reason); await ops.refetch(); } catch (e) { toast.error(e instanceof Error ? e.message : 'تعذّر'); } }}>{label}</Btn>)}</div></article>)}</div>
  </AdminShell>;
}

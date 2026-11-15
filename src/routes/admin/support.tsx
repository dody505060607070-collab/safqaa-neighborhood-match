import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminShell, Card } from "@/components/safqa/admin";
import { supabase } from "@/integrations/supabase/client";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { listTickets, TICKET_STATUS, updateTicket, type Ticket } from "@/lib/support";
import { useT } from '@/lib/prefs';
import { Btn, Chip, Field } from '@/components/safqa/ui';
import { useApp, loadTickets, updateSupportTicket, loadTicketConversation, loadAdminOperations } from '@/lib/store';
import { searchText } from '@/lib/admin-rules';
import { recordData } from '@/lib/admin-operations';
import { useUiPrefs } from '@/lib/prefs';

export const Route = createFileRoute("/admin/support")({ head: () => seo("الشكاوى والدعم", "شكاوى وتذاكر المستخدمين."), component: AdminSupport });
function AdminSupport() {
  const tr = useT();
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Ticket["status"] | "all">("open");
  const { data = [], isLoading } = useQuery({ queryKey: ["admin-tickets"], queryFn: loadTickets });
  useEffect(() => {
    const ch = supabase.channel("admin-tickets").on("postgres_changes", { event: "*", schema: "public", table: "support_tickets" }, () => void qc.invalidateQueries({ queryKey: ["admin-tickets"] })).subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [qc]);
  const [q,setQ]=useState("");
  const rows = data.filter(t=>(filter==="all"||t.status===filter)&&searchText([t.ref,t.subject,t.name],q));
  const counts = { open: data.filter((t) => t.status === "open").length, in_progress: data.filter((t) => t.status === "in_progress").length, closed: data.filter((t) => t.status === "closed").length };
  return (
    <AdminShell title="الشكاوى والدعم">
      <Field label="بحث المرجع أو الموضوع أو المستخدم" value={q} onChange={e=>setQ(e.target.value)}/>
      <div className="flex flex-wrap gap-2">{(["open", "in_progress", "closed", "all"] as const).map((k) => (
        <Chip key={k} active={filter === k} onClick={() => setFilter(k)}>{tr(k === 'all' ? 'الكل' : TICKET_STATUS[k])} ({k === 'all' ? data.length : counts[k]})</Chip>))}</div>
      {isLoading ? <div className="skeleton h-40" /> : !rows.length ? <Card><p className="text-muted-foreground">لا توجد تذاكر في هذا القسم.</p></Card> :
        rows.map((t) => <TicketRow key={t.id} t={t} onDone={() => void qc.invalidateQueries({ queryKey: ["admin-tickets"] })} />)}
    </AdminShell>
  );
}
function TicketRow({ t, onDone }: { t: Ticket; onDone: () => void }) {
  const tr = useT();
  const app=useApp();
  const {lang}=useUiPrefs();
  const templates=useQuery({queryKey:["admin-operations"],queryFn:loadAdminOperations,enabled:!!app.cloudUser});
  const history=useQuery({queryKey:["ticket-history",t.id],queryFn:()=>loadTicketConversation(t.id)});
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (patch: Parameters<typeof updateSupportTicket>[1]) => {
    setBusy(true);
    try { await updateSupportTicket(t.id, patch); toast.success(tr('تم الحفظ')); setReply('');await history.refetch();onDone(); } catch (e) { toast.error(tr(e instanceof Error ? e.message : 'تعذّر')); } finally { setBusy(false); }
  };
  return (
    <Card title={<span data-user-content>{t.category}: {t.subject}</span>} action={<span className="rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground">{tr(TICKET_STATUS[t.status])}</span>}>
      <p className="text-xs text-muted-foreground"><span className="ltr">{t.ref}</span> • {t.name || "مستخدم"} • {dateAr(t.created_at)}</p>
      <p data-user-content className="mt-3 whitespace-pre-wrap text-sm">{t.body}</p>
      <div className="mt-4 flex flex-wrap gap-3"><select aria-label="مسؤول التذكرة" className="h-11 rounded-lg border bg-card px-3" value={t.employee_id??""} onChange={e=>void save({employee_id:e.target.value||null})}><option value="">غير مسند</option>{app.employees.filter(e=>e.active).map(e=><option key={e.id} value={e.id}>{e.name}</option>)}</select><select aria-label="أولوية التذكرة" className="h-11 rounded-lg border bg-card px-3" value={t.priority} onChange={e=>void save({priority:e.target.value})}><option value="normal">عادية</option><option value="high">مرتفعة</option><option value="urgent">عاجلة</option></select><label>الموعد المستهدف<input aria-label="موعد معالجة التذكرة" className="ms-2 h-11 rounded-lg border bg-card px-3" type="datetime-local" defaultValue={t.target_at?.slice(0,16)??""} onBlur={e=>void save({target_at:e.target.value?new Date(e.target.value).toISOString():null})}/></label></div><div className="mt-4 divide-y">{(history.data??[]).map(r=><div key={r.id} className="py-3"><p data-user-content className="whitespace-pre-wrap text-sm">{r.body}</p><p className="text-xs text-muted-foreground">{dateAr(r.created_at)}</p></div>)}</div><select aria-label="رد جاهز معتمد" className="mt-4 h-11 max-w-full rounded-lg border bg-card px-3" defaultValue="" onChange={e=>{const r=templates.data?.records.find(r=>r.id===e.target.value);if(r){const d=recordData(r);setReply(String(d[lang]||d["ar"]||""));}}}><option value="">رد جاهز معتمد</option>{(templates.data?.records??[]).filter(r=>r.kind==="support_template"&&recordData(r)["approved"]).map(r=><option key={r.id} value={r.id}>{String(recordData(r)["name"])}</option>)}</select><label className="mt-4 block text-sm font-semibold">{tr('الرد على المستخدم')}
        <textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={2000} rows={3} className="mt-1 w-full rounded-[22px] border bg-background p-3 text-sm font-normal outline-none focus:border-primary" /></label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Btn disabled={busy || !reply.trim()} onClick={() => void save({ reply: reply.trim(), status: 'in_progress' })} className="h-10 w-auto text-sm">{tr('إرسال الرد')}</Btn>
        {t.status !== 'closed' && <Btn variant="soft" disabled={busy} onClick={() => void save({ status: 'closed' })} className="h-10 w-auto text-sm">{tr('إغلاق التذكرة')}</Btn>}
        {t.status === 'closed' && <Btn variant="soft" disabled={busy} onClick={() => void save({ status: 'open' })} className="h-10 w-auto text-sm">{tr('إعادة فتح')}</Btn>}
      </div>
    </Card>
  );
}

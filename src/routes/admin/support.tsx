import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AdminShell, Card } from "@/components/safqa/admin";
import { supabase } from "@/integrations/supabase/client";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { listTickets, TICKET_STATUS, updateTicket, type Ticket } from "@/lib/support";

export const Route = createFileRoute("/admin/support")({ head: () => seo("الشكاوى والدعم", "شكاوى وتذاكر المستخدمين."), component: AdminSupport });
function AdminSupport() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Ticket["status"] | "all">("open");
  const { data = [], isLoading } = useQuery({ queryKey: ["admin-tickets"], queryFn: listTickets });
  useEffect(() => {
    const ch = supabase.channel("admin-tickets").on("postgres_changes", { event: "*", schema: "public", table: "support_tickets" }, () => void qc.invalidateQueries({ queryKey: ["admin-tickets"] })).subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [qc]);
  const rows = filter === "all" ? data : data.filter((t) => t.status === filter);
  const counts = { open: data.filter((t) => t.status === "open").length, in_progress: data.filter((t) => t.status === "in_progress").length, closed: data.filter((t) => t.status === "closed").length };
  return (
    <AdminShell title="الشكاوى والدعم">
      <div className="flex flex-wrap gap-2">{(["open", "in_progress", "closed", "all"] as const).map((k) => (
        <button key={k} type="button" onClick={() => setFilter(k)} className={`rounded-full px-4 py-2 text-sm ${filter === k ? "bg-primary font-bold text-primary-foreground" : "bg-card"}`}>{k === "all" ? `الكل (${data.length})` : `${TICKET_STATUS[k]} (${counts[k]})`}</button>))}</div>
      {isLoading ? <div className="skeleton h-40" /> : !rows.length ? <Card><p className="text-muted-foreground">لا توجد تذاكر في هذا القسم.</p></Card> :
        rows.map((t) => <TicketRow key={t.id} t={t} onDone={() => void qc.invalidateQueries({ queryKey: ["admin-tickets"] })} />)}
    </AdminShell>
  );
}
function TicketRow({ t, onDone }: { t: Ticket; onDone: () => void }) {
  const [reply, setReply] = useState(t.reply ?? "");
  const [busy, setBusy] = useState(false);
  const save = async (patch: { status?: Ticket["status"]; reply?: string | null }) => {
    setBusy(true);
    try { await updateTicket(t.id, patch); toast.success("تم الحفظ وأُرسل إشعار للمستخدم"); onDone(); } catch (e) { toast.error(e instanceof Error ? e.message : "تعذّر"); } finally { setBusy(false); }
  };
  return (
    <Card title={<span>{t.category}: {t.subject}</span>} action={<span className="rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground">{TICKET_STATUS[t.status]}</span>}>
      <p className="text-xs text-muted-foreground"><span className="ltr">{t.ref}</span> • {t.name || "مستخدم"} • {dateAr(t.created_at)}</p>
      <p className="mt-3 whitespace-pre-wrap text-sm">{t.body}</p>
      <label className="mt-4 block text-sm font-semibold">الرد على المستخدم
        <textarea value={reply} onChange={(e) => setReply(e.target.value)} maxLength={2000} rows={3} className="mt-1 w-full rounded-[12px] border bg-background p-3 text-sm font-normal outline-none focus:border-primary" /></label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" disabled={busy || !reply.trim()} onClick={() => void save({ reply: reply.trim(), status: "in_progress" })} className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50">إرسال الرد</button>
        {t.status !== "closed" && <button type="button" disabled={busy} onClick={() => void save({ status: "closed" })} className="rounded-full bg-muted px-4 py-2 text-sm">إغلاق التذكرة</button>}
        {t.status === "closed" && <button type="button" disabled={busy} onClick={() => void save({ status: "open" })} className="rounded-full bg-muted px-4 py-2 text-sm">إعادة فتح</button>}
      </div>
    </Card>
  );
}

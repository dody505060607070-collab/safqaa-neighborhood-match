import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect } from "react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/safqa/admin";
import { Btn, Card, Pill, Row } from "@/components/safqa/ui";
import { refreshAdminData, updateOfficeStatus, useApp } from "@/lib/store";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/office-accounts")({ head: () => seo("حسابات المكاتب", "اعتماد المكاتب المسجّلة بحسابات حقيقية."), component: OfficeAccounts });
const ST: Record<string, string> = { pending: "قيد المراجعة", needs_info: "بحاجة لاستكمال", approved: "معتمد", rejected: "مرفوض", suspended: "موقوف" };
type Cov = { city: string; districts: string[] | "all" };
function OfficeAccounts() {
  const { adminOffices: data, ready, cloudUser, role } = useApp();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => { if (!ready || !cloudUser || role !== "admin") return; void refreshAdminData().catch(() => setError("تعذّر تحميل المكاتب")).finally(() => setLoading(false)); }, [ready, cloudUser, role]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const act = async (id: string, status: string) => {
    try { await updateOfficeStatus(id, status, notes[id] ?? ''); toast.success(`تم: ${ST[status]}`); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'تعذّر التحديث'); }
  };
  return (
    <AdminShell title="حسابات المكاتب">
      <p className="text-sm text-muted-foreground">المكاتب التي سجّلت بحسابات حقيقية. الاعتماد يبدأ الفترة التجريبية (14 يومًا) ويجعل الطلبات المطابقة تصل للمكتب.</p>
      {error && <p role="alert" className="text-destructive">{error}</p>}
      {loading ? <p>جارٍ التحميل…</p> : !data.length ? <Card>لا توجد مكاتب مسجّلة بحسابات حقيقية بعد.</Card> : data.map((o) => (
        <Card key={o.user_id} className="space-y-2">
          <div className="flex items-center justify-between"><Link to="/admin/offices/$id" params={{ id: o.user_id }} className="font-bold text-primary underline">{o.name || "بدون اسم"}</Link><Pill tone={o.status === "approved" ? "success" : o.status === "rejected" || o.status === "suspended" ? "danger" : "gold"}>{ST[o.status] ?? o.status}</Pill></div>
          <Row label="المدينة" value={o.city} /><Row label="السجل التجاري" value={<span className="ltr">{o.cr || "—"}</span>} /><Row label="رخصة فال" value={<span className="ltr">{o.fal || "—"}</span>} />
          <Row label="النطاق" value={((o.coverage as unknown as Cov[]) ?? []).map((c) => `${c.city} (${c.districts === "all" ? "كل الأحياء" : c.districts.join("، ")})`).join(" • ") || "—"} />
          <Row label="واتساب المكتب" value={<span dir="ltr">{o.phone || "—"}</span>} />
          <Row label="رقم الحساب" value={<span className="ltr text-xs">{o.user_id}</span>} />
          {o.approved_at && <Row label="تاريخ الاعتماد" value={dateAr(o.approved_at)} />}
          <input aria-label="ملاحظة القرار" placeholder="ملاحظة القرار (مطلوبة لغير الاعتماد)" value={notes[o.user_id] ?? ""} onChange={(e) => setNotes({ ...notes, [o.user_id]: e.target.value })} className="h-11 w-full rounded-[12px] border bg-card px-3 text-sm" />
          <div className="grid gap-2 sm:grid-cols-4"><Btn onClick={() => void act(o.user_id, "approved")}>اعتماد</Btn><Btn variant="outline" onClick={() => void act(o.user_id, "needs_info")}>طلب استكمال</Btn><Btn variant="danger" onClick={() => void act(o.user_id, "rejected")}>رفض</Btn><Btn variant="ghost" onClick={() => void act(o.user_id, "suspended")}>إيقاف</Btn></div>
        </Card>
      ))}
    </AdminShell>
  );
}

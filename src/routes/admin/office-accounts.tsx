import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/safqa/admin";
import { Btn, Card, Pill, Row } from "@/components/safqa/ui";
import { supabase } from "@/integrations/supabase/client";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/office-accounts")({ head: () => seo("حسابات المكاتب", "اعتماد المكاتب المسجّلة بحسابات حقيقية."), component: OfficeAccounts });
const ST: Record<string, string> = { pending: "قيد المراجعة", needs_info: "بحاجة لاستكمال", approved: "معتمد", rejected: "مرفوض", suspended: "موقوف" };
type Cov = { city: string; districts: string[] | "all" };
function OfficeAccounts() {
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});
  const { data = [], isLoading } = useQuery({ queryKey: ["office-accounts"], queryFn: async () => (await supabase.from("office_profiles").select("*").order("created_at", { ascending: false })).data ?? [] });
  const act = async (id: string, status: string) => {
    const note = notes[id]?.trim() ?? "";
    if (status !== "approved" && !note) { toast.error("أضف ملاحظة توضح السبب"); return; }
    const { error } = await supabase.from("office_profiles").update({ status, admin_note: note || null }).eq("user_id", id);
    if (error) { toast.error("تعذّر التحديث"); return; }
    const { data: u } = await supabase.auth.getUser();
    await supabase.from("audit_log").insert({ actor: u.user!.id, action: "office_status", detail: { office: id, status, note } });
    toast.success(`تم: ${ST[status]}`);
    void qc.invalidateQueries({ queryKey: ["office-accounts"] });
  };
  return (
    <AdminShell title="حسابات المكاتب">
      <p className="text-sm text-muted-foreground">المكاتب التي سجّلت بحسابات حقيقية. الاعتماد يبدأ الفترة التجريبية (14 يومًا) ويجعل الطلبات المطابقة تصل للمكتب.</p>
      {isLoading ? <p>جارٍ التحميل…</p> : !data.length ? <Card>لا توجد مكاتب مسجّلة بحسابات حقيقية بعد.</Card> : data.map((o) => (
        <Card key={o.user_id} className="space-y-2">
          <div className="flex items-center justify-between"><h2 className="font-bold">{o.name || "بدون اسم"}</h2><Pill tone={o.status === "approved" ? "success" : o.status === "rejected" || o.status === "suspended" ? "danger" : "gold"}>{ST[o.status] ?? o.status}</Pill></div>
          <Row label="المدينة" value={o.city} /><Row label="السجل التجاري" value={<span className="ltr">{o.cr || "—"}</span>} /><Row label="رخصة فال" value={<span className="ltr">{o.fal || "—"}</span>} />
          <Row label="النطاق" value={((o.coverage as unknown as Cov[]) ?? []).map((c) => `${c.city} (${c.districts === "all" ? "كل الأحياء" : c.districts.join("، ")})`).join(" • ") || "—"} />
          <Row label="رقم الحساب" value={<span className="ltr text-xs">{o.user_id}</span>} />
          {o.approved_at && <Row label="تاريخ الاعتماد" value={dateAr(o.approved_at)} />}
          <input aria-label="ملاحظة القرار" placeholder="ملاحظة القرار (مطلوبة لغير الاعتماد)" value={notes[o.user_id] ?? ""} onChange={(e) => setNotes({ ...notes, [o.user_id]: e.target.value })} className="h-11 w-full rounded-[12px] border bg-card px-3 text-sm" />
          <div className="grid gap-2 sm:grid-cols-4"><Btn onClick={() => void act(o.user_id, "approved")}>اعتماد</Btn><Btn variant="outline" onClick={() => void act(o.user_id, "needs_info")}>طلب استكمال</Btn><Btn variant="danger" onClick={() => void act(o.user_id, "rejected")}>رفض</Btn><Btn variant="ghost" onClick={() => void act(o.user_id, "suspended")}>إيقاف</Btn></div>
        </Card>
      ))}
    </AdminShell>
  );
}

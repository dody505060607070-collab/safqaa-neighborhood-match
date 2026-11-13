import { createFileRoute } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { AdminShell } from "@/components/safqa/admin";
import { Btn, Card, Pill, Row, TextArea } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { trialEnd } from "@/lib/matching";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/admin/offices/$id")({ head: () => seo("مراجعة مكتب", "اعتماد أو استكمال أو رفض المكتب."), component: Review });
function Review() {
  const { office } = useApp();
  const [note, setNote] = useState("");
  const [log, setLog] = useState<{ action: string; at: string; note: string }[]>([]);
  const act = (status: "approved" | "needs_info" | "rejected" | "suspended", label: string) => {
    if (status !== "approved" && !note.trim()) { toast.error("أضف ملاحظة توضح السبب"); return; }
    const now = new Date().toISOString();
    setState((s) => ({ office: { ...s.office, status, ...(status === "approved" && !s.office.trialEndsAt ? { entitlement: "trial_active" as const, trialEndsAt: trialEnd(now) } : {}) } }));
    setLog([{ action: label, at: now, note }, ...log]); setNote(""); toast.success(`تم: ${label}`);
  };
  if (office.status === "none") return <AdminShell title="مراجعة المكاتب"><Card>لا توجد طلبات تسجيل مكاتب حاليًا.</Card></AdminShell>;
  return (
    <AdminShell title={`مراجعة: ${office.name}`}>
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2"><div className="mb-2 flex items-center justify-between"><h2 className="font-bold">بيانات المنشأة</h2><Pill tone={office.status === "approved" ? "success" : office.status === "rejected" || office.status === "suspended" ? "danger" : "gold"}>{office.status}</Pill></div>
          <Row label="الاسم" value={office.name} /><Row label="السجل التجاري" value={<span className="ltr">{office.cr}</span>} /><Row label="رخصة فال" value={<span className="ltr">{office.fal}</span>} />
          <Row label="المدينة" value={office.city} /><Row label="النطاق" value={office.coverage.map((c) => `${c.city} (${c.districts === "all" ? "كل الأحياء" : c.districts.join("، ")})`).join(" • ")} />
          <Row label="الأنواع" value={office.types.join("، ")} /><Row label="فحص التكرار" value="لا توجد منشأة سابقة بنفس السجل" />
          {office.trialEndsAt && <Row label="نهاية التجربة" value={dateAr(office.trialEndsAt)} />}</Card>
        <Card><h2 className="mb-2 font-bold">المستندات (صلاحية خاصة)</h2>
          {Object.entries(office.docs).map(([k, v]) => <div key={k} className="flex items-center gap-2 py-1.5 text-sm"><FileText className="size-4 text-primary" />{v}</div>)}
          <p className="mt-2 text-xs text-muted-foreground">الاطلاع على المستندات يُسجّل في سجل التدقيق.</p></Card>
      </div>
      <Card className="space-y-3"><TextArea label="ملاحظة القرار" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="grid gap-2 sm:grid-cols-4"><Btn onClick={() => act("approved", "اعتماد")}>اعتماد</Btn><Btn variant="outline" onClick={() => act("needs_info", "طلب استكمال")}>طلب استكمال</Btn><Btn variant="danger" onClick={() => act("rejected", "رفض")}>رفض</Btn><Btn variant="ghost" onClick={() => act("suspended", "إيقاف")}>إيقاف</Btn></div></Card>
      <Card><h2 className="mb-2 font-bold">سجل التدقيق</h2>{log.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد إجراءات في هذه الجلسة.</p> : log.map((l, i) => <Row key={i} label={`${l.action}${l.note ? " — " + l.note : ""}`} value={dateAr(l.at)} />)}</Card>
    </AdminShell>
  );
}

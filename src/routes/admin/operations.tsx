import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "@/components/safqa/admin";
import { Card, Segmented, Pill } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/admin/operations")({ head: () => seo("الاشتراكات والبلاغات", "إدارة الاشتراكات والبلاغات."), component: Ops });
function Ops() {
  const app = useApp();
  const [tab, setTab] = useState<"subs" | "reports">("subs");
  return (
    <AdminShell title="الاشتراكات والبلاغات">
      <div className="max-w-sm"><Segmented value={tab} onChange={setTab} options={[{ id: "subs", label: "الاشتراكات" }, { id: "reports", label: "البلاغات" }]} /></div>
      {tab === "subs" ? <Card>{app.office.status === "approved" ? <div className="flex items-center justify-between"><div><p className="font-bold">{app.office.name}</p>{app.office.trialEndsAt && <p className="text-sm text-muted-foreground">نهاية التجربة: {dateAr(app.office.trialEndsAt)}</p>}</div><Pill tone={app.office.entitlement === "expired" ? "danger" : "success"}>{app.office.entitlement}</Pill></div> : <p className="text-sm text-muted-foreground">لا توجد اشتراكات فعّالة. الدفع غير مفعّل بعد.</p>}</Card>
        : <Card>{app.reports.length === 0 ? <p className="text-sm text-muted-foreground">لا توجد بلاغات.</p> : app.reports.map((r) => <div key={r.id} className="flex justify-between border-b py-2 text-sm last:border-0"><span><span className="ltr">{r.id}</span> — {r.reason} (عرض <span className="ltr">{r.offerId}</span>)</span><span className="text-muted-foreground">{dateAr(r.at)}</span></div>)}</Card>}
    </AdminShell>
  );
}

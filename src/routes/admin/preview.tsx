import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AdminShell } from "@/components/safqa/admin";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/preview")({ head: () => seo("معاينة شكل التطبيق", "شاهد شكل صفحات العميل والمكتب كما تظهر على الجوال."), component: Preview });
const SCREENS = [["/welcome", "شاشة الترحيب"], ["/home", "رئيسية العميل"], ["/requests/new/type", "طلب عقار جديد"], ["/messages", "الرسائل"], ["/office/home", "لوحة المكتب"], ["/partner", "تسجيل مكتب"]] as const;
function Preview() {
  const [w, setW] = useState(390);
  return (
    <AdminShell title="معاينة الشكل" actions={<select value={w} onChange={(e) => setW(+e.target.value)} className="h-10 rounded-[10px] border bg-card px-2 text-sm" aria-label="حجم الجهاز"><option value={360}>جوال صغير</option><option value={390}>آيفون</option><option value={430}>جوال كبير</option><option value={768}>تابلت</option></select>}>
      <p className="text-sm text-muted-foreground">معاينة للشكل فقط، تعرض الصفحات ببياناتك أنت ولا تغيّر أي بيانات لأي مستخدم.</p>
      <div className="flex gap-6 overflow-x-auto pb-4">{SCREENS.map(([to, l]) => (
        <figure key={to} className="shrink-0 space-y-2"><figcaption className="text-center text-sm font-semibold">{l}</figcaption>
          <iframe title={l} src={to} loading="lazy" style={{ width: w, height: 760 }} className="rounded-[28px] border-8 border-ink bg-background shadow-xl" /></figure>))}</div>
    </AdminShell>
  );
}

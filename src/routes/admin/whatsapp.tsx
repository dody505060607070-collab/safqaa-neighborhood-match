import { createFileRoute } from "@tanstack/react-router";
import { MessageCircle, QrCode } from "lucide-react";
import { AdminShell } from "@/components/safqa/admin";
import { seo } from "@/lib/seo";

export const Route = createFileRoute("/admin/whatsapp")({ head: () => seo("ربط واتساب", "ربط رقم واتساب عبر خادمك ومسح رمز QR."), component: WhatsApp });
const EVENTS = ["عرض جديد للعميل", "طلب جديد في نطاق المكتب", "اعتماد المكتب أو رفضه", "قرب انتهاء التجربة أو الاشتراك", "التقرير الصباحي للإدارة"];
function WhatsApp() {
  return (
    <AdminShell title="واتساب">
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="space-y-3 rounded-[18px] border bg-card p-5">
          <h2 className="flex items-center gap-2 font-bold"><MessageCircle className="size-5 text-success" />حالة الربط</h2>
          <p className="rounded-[12px] bg-muted p-3 text-sm font-semibold">غير مفعّل — بانتظار بيانات خادم واتساب</p>
          <p className="text-sm text-muted-foreground">لتفعيله نحتاج: نوع البرنامج على خادمك (مثل Evolution API أو WAHA)، اسم الـ instance، رابط الـ API، ومفتاح الـ API. يُحفظ المفتاح بشكل آمن على الخادم ولا يظهر لأحد.</p>
          <div className="grid aspect-square max-w-60 place-items-center rounded-[18px] border-2 border-dashed text-center text-sm text-muted-foreground"><span><QrCode className="mx-auto mb-2 size-12" />سيظهر رمز QR هنا بعد إدخال بيانات الخادم</span></div>
        </section>
        <section className="space-y-3 rounded-[18px] border bg-card p-5">
          <h2 className="font-bold">الرسائل التلقائية المخطط لها</h2>
          <ul className="space-y-2 text-sm">{EVENTS.map((e) => <li key={e} className="flex items-center justify-between rounded-[12px] border p-3">{e}<span className="text-xs text-muted-foreground">غير مفعّل</span></li>)}</ul>
          <p className="text-xs text-muted-foreground">سنضع حدًا يوميًا للإرسال لحماية الرقم من الحظر.</p>
        </section>
      </div>
    </AdminShell>
  );
}

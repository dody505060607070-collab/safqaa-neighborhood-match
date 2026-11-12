import { createFileRoute } from "@tanstack/react-router";
import { AlertTriangle, CalendarClock, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { OfficeGate } from "@/components/safqa/office";
import { Body, Btn, Card, LinkBtn, MobileFrame, Row, Sheet, TopBar } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/subscription")({ head: () => seo("الاشتراك والتجربة", "حالة اشتراك مكتبك والفترة التجريبية."), component: () => <OfficeGate needEntitlement={false}><Sub /></OfficeGate> });
function Sub() {
  const { office } = useApp();
  const [end, setEnd] = useState(false);
  const left = office.trialEndsAt ? Math.max(0, Math.ceil((new Date(office.trialEndsAt).getTime() - Date.now()) / 864e5)) : 0;
  const expired = office.entitlement === "expired";
  return (
    <MobileFrame>
      <TopBar title="الاشتراك والتجربة" backTo="/office/home" />
      <Body>
        {expired ? (
          <Card className="space-y-2 border-destructive/30 bg-destructive-soft text-center"><AlertTriangle className="mx-auto size-12 text-destructive" strokeWidth={1.3} /><h2 className="text-xl font-bold">انتهت الفترة التجريبية</h2>
            <ul className="space-y-1 text-start text-sm"><li>• توقف استقبال الطلبات الجديدة.</li><li>• لا يمكن إرسال عروض جديدة.</li><li>• تبقى بياناتك وعقاراتك ومحادثاتك السابقة متاحة للاطلاع.</li></ul></Card>
        ) : (
          <Card className="space-y-2 text-center"><CheckCircle2 className="mx-auto size-12 text-success" strokeWidth={1.3} /><h2 className="text-xl font-bold">{office.entitlement === "trial_active" ? "تجربة مجانية نشطة" : "اشتراك نشط"}</h2>
            {office.trialEndsAt && <p className="text-sm text-muted-foreground">متبقٍ {left} يومًا</p>}</Card>
        )}
        <Card><Row label="مدة التجربة" value="14 يومًا بعد الاعتماد" />{office.trialEndsAt && <Row label="تنتهي في" value={dateAr(office.trialEndsAt)} />}<Row label="الاستحقاق" value="يُحدد من الخادم" /></Card>
        <Card className="space-y-2"><div className="flex items-center gap-2 font-bold"><CalendarClock className="size-5 text-gold" />الباقات المدفوعة</div>
          <p className="text-sm text-muted-foreground">الدفع غير مفعّل بعد. أسعار الباقات وآلية الدفع عبر Google Play وApp Store قيد الاعتماد، وسنُشعرك عند إتاحتها.</p>
          <Btn disabled variant="outline">الاشتراك غير متاح حاليًا</Btn></Card>
        {!expired && <Btn variant="ghost" className="text-destructive" onClick={() => setEnd(true)}>إنهاء التجربة (تجريبي)</Btn>}
        <LinkBtn to="/support/new" variant="ghost">تواصل مع الدعم</LinkBtn>
      </Body>
      <Sheet open={end} onClose={() => setEnd(false)} title="إنهاء التجربة">
        <p className="mb-4 text-sm text-muted-foreground">لأغراض الاختبار: يحاكي هذا انتهاء التجربة لترى القيود المطبقة. لا يمكن إعادة التجربة للمنشأة نفسها.</p>
        <Btn variant="danger" onClick={() => { setState((s) => ({ office: { ...s.office, entitlement: "expired" } })); setEnd(false); }}>تأكيد</Btn>
      </Sheet>
    </MobileFrame>
  );
}

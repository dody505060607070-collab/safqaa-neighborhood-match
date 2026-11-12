import { Plans } from "@/components/safqa/plans";
import { createFileRoute } from "@tanstack/react-router";
import { CalendarDays, Check, ChevronLeft, Headphones, Hourglass, Info, Layers, MessageCircle } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Words } from "@/components/safqa/motion";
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
        {expired ? (<>
          <div className="flex flex-col items-center gap-3 pt-4 text-center">
            <span className="anim-float grid size-28 place-items-center rounded-full bg-gold-soft"><Hourglass className="size-14 text-gold" strokeWidth={1.3} /></span>
            <h2 className="text-2xl font-bold"><Words text="انتهت الفترة التجريبية" /></h2>
            <p className="text-sm text-muted-foreground">لن تتمكن من استقبال طلبات جديدة أو إرسال عروض حتى تفعيل اشتراكك، ويمكنك مراجعة محادثاتك السابقة.</p>
          </div>
          <Card className="flex items-center gap-3 bg-gold-soft/50"><CalendarDays className="size-6 text-gold" /><div><p className="font-bold">تفاصيل الباقات</p><p className="text-sm text-muted-foreground">لم تُعتمد الأسعار بعد</p></div></Card>
          <Link to="/messages" className="flex items-center gap-3 rounded-[18px] border bg-card p-4"><MessageCircle className="size-5 text-gold" /><span className="flex-1"><b className="block">محادثاتك السابقة</b><span className="text-xs text-muted-foreground">مراجعة المحادثات والطلبات السابقة</span></span><ChevronLeft className="size-5" /></Link>
          <Link to="/support/new" className="flex items-center gap-3 rounded-[18px] border bg-card p-4"><Headphones className="size-5 text-gold" /><span className="flex-1"><b className="block">الدعم</b><span className="text-xs text-muted-foreground">تواصل مع فريق صفقة للمساعدة</span></span><ChevronLeft className="size-5" /></Link>
        </>) : (<>
          <Card className="flex items-center gap-3 border-success/20 bg-success-soft"><CalendarDays className="size-8 text-success" /><div><p className="text-xl font-bold text-success">{left} يومًا متبقية</p><p className="text-sm">{office.entitlement === "trial_active" ? "التجربة تبدأ بعد اعتماد المكتب" : "اشتراك نشط"}</p></div></Card>
          <Card className="space-y-3"><div className="flex items-center gap-3"><Layers className="size-7 text-gold" /><div className="flex-1"><p className="font-bold">الباقة الأساسية</p><p className="text-xs text-muted-foreground">السعر لم يُعتمد بعد</p></div></div>
            <p className="font-semibold">مزايا الباقة</p>{["وصول لطلبات نطاقك", "إرسال عروض على الطلبات", "إدارة فريق المكتب"].map((x) => <p key={x} className="flex items-center gap-2 text-sm"><Check className="size-4 text-gold" />{x}</p>)}</Card>
          <p className="flex items-start gap-2 rounded-[12px] bg-gold-soft/60 p-3 text-sm"><Info className="mt-0.5 size-4 shrink-0" />خيارات الاشتراك ستتاح بعد اعتماد آلية الدفع عبر المتاجر. لا يوجد خصم الآن.</p>
          <Card><Row label="مدة التجربة" value="14 يومًا بعد الاعتماد" />{office.trialEndsAt && <Row label="تنتهي في" value={dateAr(office.trialEndsAt)} />}</Card>
        </>)}
        {!expired && <Btn variant="ghost" className="text-destructive" onClick={() => setEnd(true)}>إنهاء التجربة (تجريبي)</Btn>}
        <Plans />
        <LinkBtn to="/contract">اطلب التعاقد مع صفقة</LinkBtn>
        <LinkBtn to="/support/new" variant="ghost">تواصل مع الدعم</LinkBtn>
      </Body>
      <Sheet open={end} onClose={() => setEnd(false)} title="إنهاء التجربة">
        <p className="mb-4 text-sm text-muted-foreground">لأغراض الاختبار: يحاكي هذا انتهاء التجربة لترى القيود المطبقة. لا يمكن إعادة التجربة للمنشأة نفسها.</p>
        <Btn variant="danger" onClick={() => { setState((s) => ({ office: { ...s.office, entitlement: "expired" } })); setEnd(false); }}>تأكيد</Btn>
      </Sheet>
    </MobileFrame>
  );
}

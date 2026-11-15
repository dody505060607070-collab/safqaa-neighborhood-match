import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Ban, FileWarning, PartyPopper, XCircle } from "lucide-react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, Footer, LinkBtn, Logo, MobileFrame, Row } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { phoneDisplay } from "@/lib/phone";
import { useT } from "@/lib/prefs";
import { trialEnd } from "@/lib/matching";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/verification")({ head: () => seo("شكرًا لتعاقدك مع صفقة", "وصل طلب تعاقد مكتبك وسيتواصل معك فريق صفقة."), component: () => <RequireAuth role="office"><Verification /></RequireAuth> });
const MAP = {
  none: [FileWarning, "لم يكتمل التسجيل", "أكمل بيانات المكتب لإرسال طلب التعاقد.", "gold"],
  pending: [PartyPopper, "شكرًا لك!", "وصلنا طلب تعاقد مكتبك. سيراجع فريق صفقة بياناتك ويتواصل معك قريبًا على رقمك عبر التطبيق أو واتساب.", "gold"],
  needs_info: [FileWarning, "نحتاج بعض البيانات", "طلب فريق صفقة استكمال بعض البيانات أو الملفات.", "gold"],
  rejected: [XCircle, "لم يُقبل الطلب", "لم يُعتمد المكتب. تواصل معنا من مركز المساعدة.", "danger"],
  approved: [BadgeCheck, "تم تفعيل مكتبك", "فُتح حساب مكتبك، وتصلك طلبات منطقتك الآن.", "success"],
  suspended: [Ban, "الحساب موقوف", "تم إيقاف الحساب مؤقتًا. تواصل معنا من مركز المساعدة.", "danger"],
} as const;
function Verification() {
  const app = useApp();
  const { office, cloudUser } = app;
  const t = useT();
  const [Icon, title, desc, tone] = MAP[office.status];
  return (
    <MobileFrame>
      <Body className="pt-10">
        <div className="flex justify-center"><Logo size="md" variant="mark" /></div>
        <Card className="space-y-3 py-8 text-center">
          <span className="mx-auto grid size-20 place-items-center rounded-full border border-gold/50"><Icon className={`size-9 ${tone === "success" ? "text-success" : tone === "danger" ? "text-destructive" : "text-gold"}`} strokeWidth={1.4} /></span>
          <h1 className="text-2xl font-bold">{t(title)}</h1>
          <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted-foreground">{t(desc)}</p>
        </Card>
        <Card>
          <Row label="المكتب" value={office.name || "—"} />
          <Row label="الاسم" value={office.manager || "—"} />
          <Row label="رقم الدخول" value={<span className="ltr">{phoneDisplay(app.phone) || "—"}</span>} />
          <Row label="رخصة فال" value={<span className="ltr">{office.fal || "—"}</span>} />
          <Row label="المدينة" value={office.city || "—"} />
          {office.status === "approved" && office.trialEndsAt && <Row label="تنتهي المدة في" value={dateAr(office.trialEndsAt)} />}
        </Card>
        {office.status === "pending" && !cloudUser && <div className="rounded-[22px] border border-dashed border-gold p-4 text-xs text-accent-foreground">
          {t("إصدار تجريبي: لا يوجد فريق مراجعة متصل بعد. يمكنك محاكاة قرار الإدارة لتجربة رحلة المكتب.")}
          <Btn variant="soft" className="mt-2 h-11" onClick={() => { const now = new Date().toISOString(); setState((s) => ({ office: { ...s.office, status: "approved", entitlement: "trial_active", trialEndsAt: trialEnd(now) } })); }}>محاكاة الاعتماد (تجريبي)</Btn></div>}
      </Body>
      <Footer>
        {office.status === "approved" ? <LinkBtn to="/office/requests">الطلبات</LinkBtn>
          : office.status === "needs_info" || office.status === "none" ? <LinkBtn to="/office/setup/profile">استكمال البيانات</LinkBtn>
          : <LinkBtn to="/support" variant="outline">مركز المساعدة</LinkBtn>}
      </Footer>
    </MobileFrame>
  );
}

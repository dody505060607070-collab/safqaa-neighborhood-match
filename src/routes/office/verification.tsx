import { createFileRoute } from "@tanstack/react-router";
import { BadgeCheck, Ban, Clock, FileWarning, XCircle } from "lucide-react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, Footer, LinkBtn, MobileFrame, PageHead, Row } from "@/components/safqa/ui";
import { dateAr } from "@/lib/format";
import { trialEnd } from "@/lib/matching";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/verification")({ head: () => seo("حالة التحقق", "متابعة مراجعة بيانات مكتبك."), component: () => <RequireAuth role="office"><Verification /></RequireAuth> });
const MAP = {
  none: [FileWarning, "لم يكتمل التسجيل", "أكمل بيانات المكتب لإرسالها للمراجعة", "gold"],
  pending: [Clock, "قيد المراجعة", "يراجع فريق صفقة بيانات مكتبك ومستنداته، وعادة يستغرق ذلك يومي عمل.", "gold"],
  needs_info: [FileWarning, "يحتاج استكمالًا", "طلب فريق المراجعة استكمال بعض البيانات أو المستندات.", "gold"],
  rejected: [XCircle, "مرفوض", "لم يُعتمد المكتب. راجع الملاحظات أو تواصل مع الدعم.", "danger"],
  approved: [BadgeCheck, "معتمد", "تم اعتماد مكتبك وبدأت الفترة التجريبية.", "success"],
  suspended: [Ban, "موقوف", "تم إيقاف الحساب مؤقتًا. تواصل مع الدعم.", "danger"],
} as const;
function Verification() {
  const { office, cloudUser } = useApp();
  const [Icon, t, d, tone] = MAP[office.status];
  return (
    <MobileFrame>
      <PageHead title="حالة التحقق" />
      <Body>
        <ol className="flex items-start justify-between px-2" aria-label="مراحل التحقق">
          {["تم الإرسال", "قيد المراجعة", "الاعتماد"].map((l, i) => { const done = office.status === "approved" ? true : office.status === "none" ? false : i === 0; const cur = office.status !== "approved" && office.status !== "none" && i === 1; return (
            <li key={l} className="anim-fade-up flex flex-1 flex-col items-center gap-1 text-xs" style={{ animationDelay: `${i * 200}ms` }}>
              <span className={`grid size-10 place-items-center rounded-full border-2 ${done ? "border-gold bg-gold text-primary-foreground" : cur ? "border-primary bg-primary/10 animate-pulse" : "border-border bg-card"}`}>{done ? "✓" : i + 1}</span>
              <span className={cur ? "font-bold text-primary" : ""}>{l}</span></li>); })}
        </ol>
        <Card className="space-y-2 text-center">
          <Icon className={`mx-auto size-14 ${tone === "success" ? "text-success" : tone === "danger" ? "text-destructive" : "text-gold"}`} strokeWidth={1.3} />
          <h2 className="text-xl font-bold">{t}</h2><p className="text-sm text-muted-foreground">{d}</p>
        </Card>
        <Card><Row label="المكتب" value={office.name || "—"} /><Row label="السجل التجاري" value={<span className="ltr">{office.cr || "—"}</span>} /><Row label="رخصة فال" value={<span className="ltr">{office.fal || "—"}</span>} />
          <Row label="المدن" value={office.coverage.map((c) => c.city).join("، ") || "—"} />
          {office.trialEndsAt && <Row label="نهاية التجربة" value={dateAr(office.trialEndsAt)} />}</Card>
        {office.status === "pending" && !cloudUser && <div className="rounded-[12px] border border-dashed border-gold p-3 text-xs text-accent-foreground">
          إصدار تجريبي: لا يوجد فريق مراجعة متصل بعد. يمكنك محاكاة قرار الإدارة لتجربة رحلة المكتب.
          <Btn variant="soft" className="mt-2 h-11" onClick={() => { const now = new Date().toISOString(); setState((s) => ({ office: { ...s.office, status: "approved", entitlement: "trial_active", trialEndsAt: trialEnd(now) } })); }}>محاكاة الاعتماد (تجريبي)</Btn></div>}
      </Body>
      <Footer>
        {office.status === "approved" ? <LinkBtn to="/office/home">الانتقال للوحة المكتب</LinkBtn>
          : office.status === "needs_info" || office.status === "none" ? <LinkBtn to="/office/setup/profile">استكمال البيانات</LinkBtn>
          : <LinkBtn to="/support/new" variant="outline">تواصل مع الدعم</LinkBtn>}
      </Footer>
    </MobileFrame>
  );
}

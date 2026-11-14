import { createFileRoute, Link } from "@tanstack/react-router";
import { Settings2 } from "lucide-react";
import { OfficeGate, visibleRequests } from "@/components/safqa/office";
import { RequestCard } from "@/components/safqa/cards";
import { BellLink, Body, BottomNav, Card, Empty, LinkBtn, Logo, MobileFrame, Pill, Section, DemoTag } from "@/components/safqa/ui";
import { LanguagePicker } from '@/components/safqa/language-picker';
import { isDesignPreview } from '@/lib/design-preview';
import { useT } from '@/lib/prefs';
import { dateAr } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/office/home")({ head: () => seo("لوحة المكتب", "الطلبات الجديدة وإحصاءات نشاط مكتبك."), component: () => <OfficeGate needEntitlement={false}><OfficeHome /></OfficeGate> });
function OfficeHome() {
  const app = useApp();
  const t = useT(); const preview = isDesignPreview();
  const reqs = app.office.entitlement === "expired" ? [] : visibleRequests(app).filter(r => preview || !r.demo);
  const mine = app.offers.filter((o) => o.officeId === "me" && !o.demo);
  const stats = [["طلبات مطابقة", reqs.length], ["عروض مرسلة", mine.length], ["محادثات", app.threads.filter(t => t.officeId === "me").length], ["عقارات", app.properties.length]] as const;
  return (
    <MobileFrame>
      <header className="flex min-h-20 items-center gap-2 border-b border-gold/20 px-3"><Logo size="sm" variant="mark" /><p className="min-w-0 flex-1 text-sm font-semibold">{app.office.name}</p><LanguagePicker /><BellLink /><Link to="/account" aria-label={t('حسابي')} className="grid size-10 shrink-0 place-items-center"><Settings2 className="size-5" /></Link></header>
      <Body>
        <Link to="/office/subscription" className="flex items-center justify-between rounded-[18px] bg-ink p-4 text-ink-foreground">
          <div><p className="text-sm opacity-80">الاشتراك</p><p className="font-bold text-gold">{app.office.entitlement === "trial_active" ? "تجربة مجانية نشطة" : app.office.entitlement === "expired" ? "انتهت التجربة" : "اشتراك نشط"}</p></div>
          {app.office.trialEndsAt && <span className="text-xs opacity-80">حتى {dateAr(app.office.trialEndsAt)}</span>}
        </Link>
        <div className="grid grid-cols-2 gap-3">{stats.map(([l, v]) => <Card key={l}><p className="text-sm text-muted-foreground">{l}</p><p className="text-2xl font-bold">{v}</p></Card>)}</div>
        {preview ? <DemoTag /> : <p className="text-xs text-muted-foreground">{t('الأرقام محسوبة من بيانات حسابك الفعلية.')}</p>}
        <Section title="طلبات جديدة في نطاقك" action={<Link to="/office/requests" className="text-sm text-primary">الكل</Link>}>
          {reqs.length ? reqs.slice(0, 3).map((r) => <RequestCard key={r.id} r={r} offers={0} to="office" />) : <Empty title="لا توجد طلبات جديدة" desc="ستظهر هنا الطلبات المطابقة لنطاق خدمتك" action={<LinkBtn to="/office/setup/coverage" variant="outline">تعديل النطاق</LinkBtn>} />}
        </Section>
        <div className="grid grid-cols-2 gap-2"><LinkBtn to="/office/setup/profile" variant="outline">ملف المكتب</LinkBtn><LinkBtn to="/office/tasks" variant="outline">مهام المكتب</LinkBtn><LinkBtn to="/office/team" variant="outline">فريق المكتب</LinkBtn><LinkBtn to="/office/setup/coverage" variant="outline">نطاق الخدمة</LinkBtn><LinkBtn to="/support" variant="outline">تواصل مع الدعم</LinkBtn></div>
        <Pill tone="success">المكتب معتمد</Pill>
      </Body>
      <BottomNav kind="office" />
    </MobileFrame>
  );
}

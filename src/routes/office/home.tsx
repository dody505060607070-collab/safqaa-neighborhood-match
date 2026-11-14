import { createFileRoute, Link } from "@tanstack/react-router";
import { Settings2, FileText, MapPin, MessageCircle, BellRing } from "lucide-react";
import architecture from '@/assets/office-architecture.webp';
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
  const chats = app.threads.filter(t => t.officeId === "me");
  const stats = [["طلبات مطابقة", reqs.length], ["محادثات مع العملاء", chats.length], ["رسائل جديدة", chats.reduce((n, t) => n + t.unread, 0)], ["مدن الخدمة", app.office.coverage.length]] as const;
  const icons = [FileText, MessageCircle, BellRing, MapPin];
  return (
    <MobileFrame>
      <header className="flex min-h-20 items-center gap-2 border-b border-gold/20 px-3"><Logo size="sm" variant="mark" /><p className="min-w-0 flex-1 text-sm font-semibold">{app.office.name}</p><LanguagePicker /><BellLink /><Link to="/account" aria-label={t('حسابي')} className="grid size-10 shrink-0 place-items-center"><Settings2 className="size-5" /></Link></header>
      <Body>
        <figure className="office-visual relative overflow-hidden rounded-lg border"><img src={architecture} alt={t('مجسم معماري توضيحي')} width={1536} height={1024} className="aspect-[3/1] w-full object-cover" /><figcaption className="absolute bottom-2 start-2 rounded bg-card/95 px-2 py-1 text-[10px] text-muted-foreground">{t('صورة توضيحية')}</figcaption></figure>
        <Link to="/office/subscription" className="flex items-center justify-between rounded-[18px] bg-ink p-4 text-ink-foreground">
          <div><p className="text-sm opacity-80">الاشتراك</p><p className="font-bold text-gold">{app.office.entitlement === "trial_active" ? "تجربة مجانية نشطة" : app.office.entitlement === "expired" ? "انتهت التجربة" : "اشتراك نشط"}</p></div>
          {app.office.trialEndsAt && <span className="text-xs opacity-80">حتى {dateAr(app.office.trialEndsAt)}</span>}
        </Link>
        <div className="grid grid-cols-2 gap-3">{stats.map(([l, v], i) => { const I = icons[i] ?? FileText; return <Card key={l} className="office-stat"><span className="mb-3 grid size-9 place-items-center rounded-lg bg-accent text-primary"><I className="size-4" /></span><p className="text-sm text-muted-foreground">{t(l)}</p><p className="mt-1 text-2xl font-bold">{v}</p></Card>; })}</div>
        {preview ? <DemoTag /> : <p className="text-xs text-muted-foreground">{t('الأرقام محسوبة من بيانات حسابك الفعلية.')}</p>}
        <p className="rounded-[14px] border border-gold/30 bg-gold-soft/30 p-3 text-xs leading-relaxed">{t('تصلك الطلبات الجديدة في مدنك هنا وعلى واتساب. افتح الطلب واضغط «تواصل مع صاحب الطلب».')}</p>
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

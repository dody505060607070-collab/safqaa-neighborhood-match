import { createFileRoute, Link } from "@tanstack/react-router";
import { Plus } from "lucide-react";
import { BellLink, Body, BottomNav, Empty, LinkBtn, Logo, MobileFrame, Section } from "@/components/safqa/ui";
import { RequestCard } from "@/components/safqa/cards";
import { Marquee, Words } from "@/components/safqa/motion";
import { purposeLabel, typeLabel } from "@/lib/data";
import { range } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { useT } from "@/lib/prefs";
import residence from "@/assets/home-residence-dusk.webp";
import lounge from "@/assets/partner-office-lounge.webp";

export const Route = createFileRoute("/home")({ head: () => seo("الرئيسية", "اطلب عقارك الجديد وتواصل مباشرة مع مكاتب مدينتك."), component: HomePage });
function HomePage() {
  const app = useApp();
  const t = useT();
  const active = app.requests.filter((r) => r.status === "active");
  const latest = active[0];
  return (
    <MobileFrame>
      <header className="flex min-h-20 items-center gap-3 border-b border-gold/20 px-4">
        <Logo size="sm" variant="signature" />
        <p className="min-w-0 flex-1 text-base font-semibold">{app.verified ? `${t("مرحبًا")} ${app.name}` : t("مرحبًا بك")}</p>
        <BellLink />
      </header>
      <Body>
        <div className="safqa-hero relative mt-2 overflow-hidden rounded-[32px] border border-gold/30 bg-card px-6 py-8">
          <img src={residence} alt="" width={1024} height={1024} className="anim-ken pointer-events-none absolute inset-y-0 end-0 h-full w-[48%] object-cover opacity-90 [mask-image:linear-gradient(to_left,black_35%,transparent)] rtl:[mask-image:linear-gradient(to_right,black_35%,transparent)]" />
          <div className="relative z-10 w-[62%] min-w-0 max-w-md space-y-5">
            <h2 className="text-2xl font-bold leading-snug sm:text-3xl"><Words key={t("رجوع")} text={t("وش العقار\nاللي تبحث عنه؟")} delay={150} step={110} /></h2>
            <p className="text-sm text-muted-foreground">{t("قدّم طلبك مرة واحدة، ويصل لمكاتب مدينتك المعتمدة.")}</p>
            <Link to="/requests/new/type" data-flow="primary" data-arrow="" className="flow-btn press anim-fade-up [animation-delay:500ms] inline-flex h-[52px] items-center gap-2 whitespace-nowrap rounded-full bg-primary px-6 text-base font-semibold text-primary-foreground"><Plus className="size-5" />{t("طلب عقار جديد")}</Link>
          </div>
        </div>
        <div data-reveal className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold"><span className="size-2 animate-pulse rounded-full bg-success" />أحدث الطلبات على صفقة <span className="text-xs font-normal text-muted-foreground">(بيانات تجريبية)</span></p>
          <Marquee>{app.requests.filter((r) => r.status === "active").map((r) => (
            <span key={r.id} className="flex shrink-0 items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm"><span className="font-semibold">{typeLabel(r.type)} {purposeLabel(r.purpose)}</span><span className="text-muted-foreground">{r.city} • {range(r.min, r.max, r.period)}</span></span>))}</Marquee>
        </div>
        <Section title="طلبك النشط" action={active.length > 1 ? <Link to="/requests" className="text-sm text-primary">عرض الكل</Link> : undefined}>
          {!app.ready ? <div className="skeleton h-28" /> : latest ? <RequestCard r={latest} offers={app.offers.filter((o) => o.requestId === latest.id && o.status !== "withdrawn").length} /> :
            <Empty title="لا يوجد طلب نشط" desc="قدّم طلبك الأول وستتواصل معك مكاتب مدينتك" action={<LinkBtn to="/requests/new/type">طلب جديد</LinkBtn>} />}
        </Section>
        <Link to="/partner" className="relative block overflow-hidden rounded-[28px] border border-gold/30 bg-ink text-ink-foreground">
          <img src={lounge} alt="" loading="lazy" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover opacity-60" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-l from-ink via-ink/70 to-transparent rtl:bg-gradient-to-l ltr:bg-gradient-to-r" />
          <div className="relative p-6"><p className="font-bold text-gold">هل تمثّل مكتبًا عقاريًا؟</p><p className="mt-1 max-w-[70%] text-sm opacity-80">انضم كشريك واستقبل طلبات مدينتك على واتساب وداخل التطبيق</p></div>
        </Link>
      </Body>
      <BottomNav />
    </MobileFrame>
  );
}

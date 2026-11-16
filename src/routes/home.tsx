import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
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

export const Route = createFileRoute("/home")({ head: () => seo("الرئيسية", "اطلب عقارك وخل مكاتب مدينتك المعتمدة تتواصل معك."), component: HomePage });
function HomePage() {
  const app = useApp();
  const t = useT();
  const active = app.requests.filter((r) => r.status === "active");
  const latest = active[0];
  return (
    <MobileFrame>
      <header className="safqa-glass-bar relative z-30 grid min-h-28 grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-b-[32px] border-b border-gold/20 px-4">
        {/* Greets only a signed-in person by their own name; nothing generic. */}
        <p className="min-w-0 truncate text-sm font-semibold">{app.verified && app.name.trim() ? <>{t("مرحبًا")}، <span data-user-content>{app.name.trim().split(" ")[0]}</span></> : null}</p>
        <Logo size="header" />
        <div className="flex justify-end"><BellLink /></div>
      </header>
      <Body>
        <div className="safqa-hero relative mt-2 overflow-hidden rounded-[32px] border border-gold/30 bg-card px-6 py-8">
          <img src={residence} alt="" width={1024} height={1024} className="anim-ken pointer-events-none absolute inset-y-0 end-0 h-full w-[48%] object-cover opacity-90 [mask-image:linear-gradient(to_left,black_35%,transparent)] rtl:[mask-image:linear-gradient(to_right,black_35%,transparent)]" />
          <div className="relative z-10 w-[62%] min-w-0 max-w-md space-y-5">
            <h2 className="text-2xl font-bold leading-snug sm:text-3xl"><Words key={t("رجوع")} text={t("وش العقار\nاللي في بالك؟")} delay={150} step={110} /></h2>
            <p className="text-sm text-muted-foreground">{t("اطلبه مرة وحدة، ويوصل لكل مكاتب مدينتك المعتمدة.")}</p>
            <Link to="/requests/new/type" className="press anim-fade-up [animation-delay:500ms] inline-flex h-[52px] items-center gap-3 whitespace-nowrap rounded-full bg-primary pe-2 ps-6 text-base font-semibold text-primary-foreground transition-[filter] hover:brightness-110"><span>{t("اطلب عقارك")}</span><span className="grid size-9 place-items-center rounded-full bg-primary-foreground/15"><ArrowLeft className="size-4 ltr:rotate-180" /></span></Link>
          </div>
        </div>
        {app.requests.some((r) => r.status === "active") && <div data-reveal className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold"><span className="size-2 animate-pulse rounded-full bg-success" />تتابعها المكاتب الحين</p>
          <Marquee>{app.requests.filter((r) => r.status === "active").map((r) => (
            <span key={r.id} className="flex shrink-0 items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm"><span className="font-semibold">{typeLabel(r.type)} {purposeLabel(r.purpose)}</span><span className="text-muted-foreground">{r.city} • {range(r.min, r.max, r.period)}</span></span>))}</Marquee>
        </div>}
        <Section title="طلبات عقارك" action={active.length > 1 ? <Link to="/requests" className="text-sm text-primary">عرض الكل</Link> : undefined}>
          {!app.ready ? <div className="skeleton h-28" /> : latest ? <RequestCard r={latest} offers={app.offers.filter((o) => o.requestId === latest.id && o.status !== "withdrawn").length} /> :
            <Empty title="ما عندك طلبات للحين" desc="اطلب عقارك الأول، وخل مكاتب مدينتك تتواصل معك" action={<LinkBtn to="/requests/new/type">اطلب عقارك</LinkBtn>} />}
        </Section>
        <Link to="/partner" className="relative block overflow-hidden rounded-[28px] border border-gold/30 bg-ink text-ink-foreground">
          <img src={lounge} alt="" loading="lazy" width={1280} height={720} className="absolute inset-0 h-full w-full object-cover opacity-60" />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-l from-ink via-ink/70 to-transparent rtl:bg-gradient-to-l ltr:bg-gradient-to-r" />
          <div className="relative p-6"><p className="font-bold text-gold">عندك مكتب عقاري؟</p><p className="mt-1 max-w-[70%] text-sm opacity-80">انضم لصفقة وتوصلك طلبات مدينتك على واتساب وداخل التطبيق</p></div>
        </Link>
      </Body>
      <BottomNav />
    </MobileFrame>
  );
}

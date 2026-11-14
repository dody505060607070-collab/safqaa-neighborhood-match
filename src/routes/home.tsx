import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, BadgeCheck, ChevronLeft, ClipboardList, Handshake, Inbox, Plus } from "lucide-react";
import { BellLink, Body, BottomNav, DemoTag, Empty, Initials, LinkBtn, Logo, MobileFrame, Section } from "@/components/safqa/ui";
import { RequestCard } from "@/components/safqa/cards";
import villa from "@/assets/villa.webp";
import { OFFICES } from "@/lib/data";
import { Marquee, Words } from "@/components/safqa/motion";
import { purposeLabel, typeLabel } from "@/lib/data";
import { range } from "@/lib/format";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";
import { useT } from "@/lib/prefs";

export const Route = createFileRoute("/home")({ head: () => seo("الرئيسية", "اطلب عقارك الجديد وتابع العروض الواردة من المكاتب."), component: HomePage });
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
        <div className="relative overflow-hidden rounded-[20px] bg-gold-soft">
          <img src={villa} alt="" width={1024} height={768} className="anim-ken absolute inset-y-0 start-auto end-0 h-full w-[42%] object-cover opacity-90 [mask-image:linear-gradient(to_left,black,transparent)]" />
          <div className="relative z-10 w-[60%] min-w-0 space-y-4 p-5">
            <h2 className="text-xl font-bold leading-snug sm:text-2xl"><Words key={t("رجوع")} text={t("وش العقار\nاللي تبحث عنه؟")} delay={150} step={110} /></h2>
            <Link to="/requests/new/type" className="press anim-fade-up [animation-delay:500ms] inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-[14px] bg-primary px-4 text-sm font-semibold sm:px-5 sm:text-base text-primary-foreground"><Plus className="size-5" />{t("طلب عقار جديد")}</Link>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-[18px] border bg-card p-4 text-center text-xs">
          {[[ClipboardList, "قدّم طلبك"], [Inbox, "استقبل العروض"], [Handshake, "اختر الأنسب"]].map(([I, l], i) => {
            const Icon = I as typeof Inbox;
            return <div key={i} className="flex items-center gap-3">{i > 0 && <ArrowLeft className="size-4 text-muted-foreground" />}<div className="flex flex-col items-center gap-1"><Icon className="anim-float size-7 text-foreground/80" style={{ animationDelay: `${i * 400}ms` }} strokeWidth={1.4} />{t(l as string)}</div></div>;
          })}
        </div>
        <div data-reveal className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold"><span className="size-2 animate-pulse rounded-full bg-success" />أحدث الطلبات على صفقة <span className="text-xs font-normal text-muted-foreground">(بيانات تجريبية)</span></p>
          <Marquee>{app.requests.filter((r) => r.status === "active").map((r) => (
            <span key={r.id} className="flex shrink-0 items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm"><span className="font-semibold">{typeLabel(r.type)} {purposeLabel(r.purpose)}</span><span className="text-muted-foreground">{r.city} • {range(r.min, r.max, r.period)}</span></span>))}</Marquee>
        </div>
        <Section title="طلبك النشط" action={active.length > 1 ? <Link to="/requests" className="text-sm text-primary">عرض الكل</Link> : undefined}>
          {!app.ready ? <div className="skeleton h-28" /> : latest ? <RequestCard r={latest} offers={app.offers.filter((o) => o.requestId === latest.id && o.status !== "withdrawn").length} /> :
            <Empty title="لا يوجد طلب نشط" desc="قدّم طلبك الأول وستصلك العروض المناسبة" action={<LinkBtn to="/requests/new/type">طلب جديد</LinkBtn>} />}
        </Section>
        <Section title="مكاتب في منطقتك" action={<DemoTag />}>
          {OFFICES.slice(0, 2).map((o) => (
            <Link key={o.id} to="/offices/$id" params={{ id: o.id }} className="flex items-center gap-3 rounded-[18px] border bg-card p-4">
              <Initials name={o.name} />
              <div className="flex-1"><div className="flex items-center gap-1 font-bold">{o.name}<BadgeCheck className="size-4 text-gold" aria-label="معتمد" /></div><div className="text-sm text-muted-foreground">مكتب عقاري في {o.city}</div></div>
              <ChevronLeft className="size-5 text-muted-foreground" />
            </Link>
          ))}
        </Section>
        <Link to="/partner" className="block rounded-[18px] bg-ink p-5 text-ink-foreground"><p className="font-bold text-gold">هل تمثّل مكتبًا عقاريًا؟</p><p className="mt-1 text-sm opacity-80">انضم كشريك واستقبل طلبات العملاء في نطاقك</p></Link>
      </Body>
      <BottomNav />
    </MobileFrame>
  );
}

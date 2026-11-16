import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, Inbox, LifeBuoy, MapPinned, MessageCircle } from "lucide-react";
import { BackButton, Body, Btn, Footer, Logo, MobileFrame } from "@/components/safqa/ui";
import { LanguagePicker } from "@/components/safqa/language-picker";
import { Words } from "@/components/safqa/motion";
import { useT } from "@/lib/prefs";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/partner")({ head: () => seo("انضم كمكتب عقاري", "تعاقد مع صفقة واستقبل طلبات العقار في منطقتك على جوالك.", "/partner"), component: Partner });
const BENEFITS = [
  [Inbox, "طلبات حقيقية في منطقتك", "كل طلب عقار جديد في المناطق التي تخدمها يصلك بكل تفاصيله"],
  [MessageCircle, "تنبيه فوري على واتساب", "يصل الطلب إلى رقمك مباشرة وداخل التطبيق"],
  [MapPinned, "أنت تحدد مناطقك", "تحدد صفقة معك المناطق والمدة المناسبة لمكتبك"],
  [BadgeCheck, "مكتب معتمد", "بعد مراجعة السجل التجاري أو رخصة فال من فريق صفقة"],
  [LifeBuoy, "دعم مباشر", "فريق صفقة معك عبر التطبيق وواتساب"],
] as const;
function Partner() {
  const app = useApp();
  const t = useT();
  const nav = useNavigate();
  const start = () => {
    if (!app.ready) return;
    if (app.role === "admin") { nav({ to: "/admin" }); return; }
    if (!app.verified) { setState(() => ({ role: "office", roleIntent: "office", afterAuth: "/office/setup/profile" })); nav({ to: "/auth/phone" }); return; }
    setState(() => ({ role: "office" })); nav({ to: app.office.status === "approved" ? "/office/requests" : app.office.status === "none" || app.office.status === "needs_info" ? "/office/setup/profile" : "/office/verification" });
  };
  return (
    <MobileFrame>
      <div className="flex items-center justify-between px-3 pt-3"><BackButton /><LanguagePicker /></div>
      <Body className="pt-2">
        <div className="flex flex-col items-center gap-4 rounded-[32px] border border-gold/30 px-6 py-10 text-center">
          <Logo size="lg" variant="mark" animate />
          <h1 className="text-[26px] font-bold leading-snug"><Words text={t("طلبات عقارية من منطقتك\nتصل مكتبك مباشرة")} delay={150} step={110} /></h1>
          <p className="text-sm text-muted-foreground">{t("صفقة تربط مكتبك بالباحثين عن عقار في منطقتك.")}</p>
        </div>
        <ul className="space-y-3">
          {BENEFITS.map(([Icon, title, desc], i) => (
            <li key={title} data-reveal className="flex items-center gap-4 rounded-[26px] border border-gold/20 bg-card px-5 py-4" style={{ transitionDelay: `${i * 60}ms` }}>
              <span className="grid size-12 shrink-0 place-items-center rounded-full border border-gold/40"><Icon className="size-5 text-gold" strokeWidth={1.5} /></span>
              <div><p className="font-bold">{t(title)}</p><p className="text-sm text-muted-foreground">{t(desc)}</p></div>
            </li>
          ))}
        </ul>
      </Body>
      <Footer><Btn disabled={!app.ready} onClick={start}>{app.role === "office" && app.office.status === "approved" ? "الطلبات" : "تعاقد معنا"}</Btn></Footer>
    </MobileFrame>
  );
}

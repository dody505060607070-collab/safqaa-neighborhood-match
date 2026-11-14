import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BadgeCheck, Inbox, MapPinned, MessageCircle } from "lucide-react";
import { Body, Btn, Card, Footer, MobileFrame, PageHead, TopBar } from "@/components/safqa/ui";
import villa from "@/assets/villa.webp";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/partner")({ head: () => seo("انضم كشريك", "سجّل مكتبك العقاري واستقبل طلبات العملاء في نطاقك.", "/partner"), component: Partner });
function Partner() {
  const app = useApp();
  const nav = useNavigate();
  const start = () => {
    if (!app.ready) return;
    if (app.role === 'admin') { nav({ to: '/admin' }); return; }
    if (!app.verified) { setState(() => ({ role: "office", roleIntent: "office", afterAuth: "/office/setup/profile" })); nav({ to: "/auth/phone" }); return; }
    setState(() => ({ role: "office" })); nav({ to: app.office.status === "approved" ? "/office/home" : app.office.status === "none" ? "/office/setup/profile" : "/office/verification" });
  };
  return (
    <MobileFrame>
      <div className="relative h-56 overflow-hidden"><img src={villa} alt="" width={1024} height={768} className="anim-ken h-full w-full object-cover" /><div className="absolute start-2 top-2 rounded-full bg-card/80"><TopBar /></div></div>
      <div className="-mt-6 rounded-t-[28px] bg-background pt-4"><PageHead title="انضم كشريك" sub="طلبات عقارية من منطقتك" /></div>
      <Body>
        {[[Inbox, "طلبات مطابقة لنطاقك", "تصلك الطلبات في المدن والأحياء وأنواع العقار التي تخدمها فقط"], [MapPinned, "حدد نطاق خدمتك", "اختر المدن والأحياء أو كل أحياء المدينة"], [MessageCircle, "تواصل مباشر", "محادثة مع العميل حول طلبه، ورقمه يظهر بموافقته"], [BadgeCheck, "شارة مكتب معتمد", "بعد التحقق من السجل التجاري ورخصة فال"]].map(([I, t, d], i) => {
          const Icon = I as typeof Inbox;
          return <Card key={i} className="flex gap-3"><Icon className="size-7 shrink-0 text-gold" strokeWidth={1.4} /><div><p className="font-bold">{t as string}</p><p className="text-sm text-muted-foreground">{d as string}</p></div></Card>;
        })}
        <p className="rounded-[12px] bg-gold-soft p-3 text-sm">تجربة مجانية 14 يومًا تبدأ بعد اعتماد المكتب، مرة واحدة لكل منشأة.</p>
      </Body>
      <Footer><Btn disabled={!app.ready} onClick={start}>{app.role === 'office' && app.office.status === 'approved' ? 'لوحة المكتب' : 'تسجيل مكتب'}</Btn></Footer>
    </MobileFrame>
  );
}

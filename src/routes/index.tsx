import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { Logo, MobileFrame } from "@/components/safqa/ui";
import { Words } from "@/components/safqa/motion";
import { seo } from "@/lib/seo";
import { useApp } from "@/lib/store";

export const Route = createFileRoute("/")({ head: () => seo("عقارك يبدأ بطلب", "صفقة: قدّم طلبك العقاري واستقبل عروضًا من مكاتب معتمدة في السعودية.", "/"), component: Splash });

function Splash() {
  const app = useApp();
  const nav = useNavigate();
  useEffect(() => {
    if (!app.ready) return;
    const t = setTimeout(() => {
      if (!app.verified) nav({ to: app.cloudUser && !app.phone ? "/auth/complete" : "/welcome" });
      else if (!app.phone) nav({ to: app.cloudUser ? "/auth/complete" : "/auth/phone" });
      else nav({ to: app.role === "office" ? "/office/home" : app.role === "admin" ? "/admin" : "/home" });
    }, 1400);
    return () => clearTimeout(t);
  }, [app.ready, app.verified, app.role, app.phone, app.cloudUser, nav]);
  return (
    <MobileFrame dark>
      <div className="flex flex-1 flex-col items-center justify-center gap-8 animate-in fade-in duration-700">
        <Logo size="lg" animate boxed />
        <div className="h-px w-12 origin-center bg-gold anim-fade-up [animation-delay:600ms]" />
        <p className="text-xl"><Words text="عقارك يبدأ بطلب" delay={800} step={140} /></p>
      </div>
    </MobileFrame>
  );
}

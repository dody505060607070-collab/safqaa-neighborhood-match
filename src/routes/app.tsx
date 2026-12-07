import { createFileRoute, Link } from "@tanstack/react-router";
import { Apple, Globe, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Body, Logo, MobileFrame, TopBar } from "@/components/safqa/ui";
import { platformOf, storeLinkFor, STORE_LINKS, type Platform } from "@/lib/app-links";
import { useT } from "@/lib/prefs";
import { seo } from "@/lib/seo";
import { Capacitor } from '@capacitor/core';
import { useNativePlatform } from '@/lib/native';

export const Route = createFileRoute("/app")({ head: () => seo("حمّل تطبيق صفقة", "تطبيق صفقة على Google Play وApp Store: اطلب عقارك وخلّ المكاتب المعتمدة تتواصل معك.", "/app"), component: AppDownload });

/** One shareable download link: opens the right store for the phone once that store page is live. */
function AppDownload() {
  const t = useT();
  const native = useNativePlatform();
  const [platform, setPlatform] = useState<Platform>("other");
  useEffect(() => {
    if (Capacitor.isNativePlatform()) { window.location.replace('/welcome'); return; }
    const p = platformOf(navigator.userAgent, navigator.maxTouchPoints);
    setPlatform(p);
    const link = storeLinkFor(p);
    if (link) window.location.replace(link);
  }, []);
  const stores = [
    { id: "android" as const, name: "Google Play", sub: "Android", Icon: Play, href: STORE_LINKS.android },
    { id: "ios" as const, name: "App Store", sub: "iPhone", Icon: Apple, href: STORE_LINKS.ios },
  ];
  if (native) return null;
  return (
    <MobileFrame>
      <TopBar title="تطبيق صفقة" />
      <Body className="space-y-5 pt-4 text-center">
        <div className="flex justify-center py-4"><Logo size="lg" /></div>
        <h1 className="text-2xl font-bold">{t("صفقة في جوالك")}</h1>
        <p className="text-sm leading-relaxed text-muted-foreground">{t("اطلب عقارك، وتجيك المكاتب المعتمدة في مدينتك على واتساب وداخل التطبيق.")}</p>
        <div className="grid gap-3">
          {stores.map(({ id, name, sub, Icon, href }) => {
            const mine = platform === id;
            const inner = <>
              <Icon className="size-7 text-gold" />
              <span className="flex-1 text-start"><span className="block text-xs text-muted-foreground">{t(href ? "حمّله من" : "قريبًا على")}</span><span className="block text-lg font-bold" data-no-translate>{name}</span></span>
              <span className="rounded-full border px-3 py-1 text-xs text-muted-foreground">{href ? sub : t("قريبًا")}</span>
            </>;
            const cls = `flex items-center gap-3 rounded-[26px] border bg-card p-4 ${mine ? "border-gold" : ""}`;
            return href ? <a key={id} href={href} className={`press ${cls} hover:border-gold`} rel="noopener">{inner}</a> : <div key={id} aria-disabled className={`${cls} opacity-80`}>{inner}</div>;
          })}
        </div>
        {!storeLinkFor(platform) && <p className="text-xs text-muted-foreground">{t("التطبيق قيد النشر في المتاجر. تقدر تستخدم صفقة الآن من المتصفح بنفس المزايا.")}</p>}
        <Link to="/" className="press flow-btn inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary font-semibold text-primary-foreground"><Globe className="size-5" />{t("افتح صفقة الآن")}</Link>
        <Link to="/contact" className="block text-sm text-primary underline">{t("الدعم والتواصل")}</Link>
      </Body>
    </MobileFrame>
  );
}

import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Opening } from "@/components/safqa/opening";
import { splashDuration, SPLASH_FADE_MS, SPLASH_SEEN_KEY } from '@/lib/splash';
import { seo } from "@/lib/seo";
import { accountDestination, needsPhoneCompletion } from "@/lib/auth-access";
import { useApp } from "@/lib/store";

import openingLogo from "@/assets/safqa-logo-clear.webp";

export const Route = createFileRoute("/")({
  head: () => {
    const page = seo("عقارك يبدأ بطلب", "صفقة: قدّم طلبك العقاري واستقبل عروضًا من مكاتب معتمدة في السعودية.", "/");
    // The opening is built from the logo, so fetch it as early as possible.
    return { ...page, links: [...(page.links ?? []), { rel: "preload", as: "image", href: openingLogo, type: "image/webp", fetchPriority: "high" }] };
  },
  component: Splash,
});

function Splash() {
  const app = useApp();
  const nav = useNavigate();
  const [mode, setMode] = useState<'first' | 'short' | 'reduced'>('first');
  const [complete, setComplete] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => {
    let seen = false;
    try { seen = localStorage.getItem(SPLASH_SEEN_KEY) === '1'; } catch { /* Private browsing still gets an opening. */ }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setMode(reduced ? 'reduced' : seen ? 'short' : 'first');
    const timer = setTimeout(() => {
      try { localStorage.setItem(SPLASH_SEEN_KEY, '1'); } catch { /* Storage is optional. */ }
      setComplete(true);
    }, splashDuration(seen, reduced));
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!app.ready || !complete) return;
    setLeaving(true);
    const t = setTimeout(() => {
      if (needsPhoneCompletion(app.cloudUser, app.phone, app.role)) nav({ to: "/auth/complete" });
      else if (!app.verified) nav({ to: "/welcome" });
      else nav({ to: accountDestination(app.role, app.office.status) });
    }, SPLASH_FADE_MS);
    return () => clearTimeout(t);
  }, [app.ready, app.verified, app.role, app.phone, app.cloudUser, app.office.status, complete, nav]);
  return <Opening mode={mode} leaving={leaving} />;
}

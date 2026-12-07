import { joinPresence, trackView } from "@/lib/track";
import { loadUiPrefs, useT, useUiPrefs } from "@/lib/prefs";
import { applyDomLanguage } from "@/lib/dom-translate";
import { startCatalog } from '@/lib/catalog';
import { Logo } from '@/components/safqa/ui';
import { Button } from '@/components/ui/button';
import { CookieConsent } from '@/components/safqa/cookie-consent';
import { SignInGreeting } from '@/components/safqa/greeting';
import { PushPermission } from '@/components/safqa/push-permission';
import { startNativePolish } from '@/lib/native';
import { isDesignPreview } from '@/lib/design-preview';
import { setUiPrefs } from '@/lib/prefs';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { startCloudSync } from "@/lib/cloud";
import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";

function NotFoundComponent() {
  const t = useT();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <div className="mb-6 flex justify-center"><Logo size="lg" /></div>
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{t('الصفحة غير موجودة')}</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('الصفحة التي تبحث عنها غير موجودة أو تم نقلها.')}
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="flow-btn inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t('العودة للرئيسية')}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: ErrorComponentProps) {
  const t = useT();
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {t('تعذّر تحميل الصفحة')}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('حدث خطأ غير متوقع. أعد المحاولة أو ارجع للرئيسية.')}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button
            data-flow="primary"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {t('إعادة المحاولة')}
          </Button>
          <a
            href="/"
            data-flow="outline"
            className="flow-btn inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {t('العودة للرئيسية')}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    // Replace these placeholders with the app's name and description when first building the app.
    // Each content route, / included, must still set its own head(). Never add og:image or
    // twitter:image here: every page without its own would inherit the root's preview image.
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "viewport-fit", content: "cover" },
      { name: "theme-color", content: "#1A1917" },
      { name: "application-name", content: "صفقة SAFQA" },
      { name: "apple-mobile-web-app-title", content: "صفقة" },
      { title: "صفقة SAFQA — اطلب عقارك والعروض توصلك" },
      { name: "description", content: "صفقة: منصة سعودية لطلبات العقار. اكتب ما تبحث عنه من شراء أو إيجار، واستقبل عروضًا من مكاتب عقارية معتمدة، وقارن وتواصل بأمان." },
      { property: "og:title", content: "صفقة SAFQA" },
      { property: "og:description", content: "قدّم طلبك العقاري واستقبل عروضًا من مكاتب معتمدة." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
          ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className="dark" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const { lang } = useUiPrefs();
  useEffect(() => startNativePolish(), []);
  useEffect(() => {
    if (isDesignPreview()) {
      const p = new URLSearchParams(location.search); const language = p.get('previewLang');
      setUiPrefs({ lang: language === 'en' || language === 'ur' ? language : 'ar', theme: p.get('previewTheme') === 'light' ? 'light' : 'dark' });
      return;
    }
    startCloudSync(); loadUiPrefs(); startCatalog();
  }, []);
  // Whole-page translation after React has committed the new language.
  useEffect(() => { applyDomLanguage(lang); }, [lang]);
  const pathname = useRouterState({ select: (st) => st.location.pathname });
  useEffect(() => { if (isDesignPreview()) return; const update = () => { trackView(pathname); joinPresence(pathname); }; update(); window.addEventListener('safqa-consent', update); return () => window.removeEventListener('safqa-consent', update); }, [pathname]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <SignInGreeting />
      {!isDesignPreview() && <PushPermission />}
      <Toaster position="top-center" dir={lang === 'en' ? 'ltr' : 'rtl'} richColors />
      {!isDesignPreview() && pathname !== '/' && <CookieConsent />}
    </QueryClientProvider>
  );
}

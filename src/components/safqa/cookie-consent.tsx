import { useEffect, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Btn } from './ui';
import { CONSENT_KEY, setAnalyticsConsent } from '@/lib/consent';
import { useT } from '@/lib/prefs';
import { isDesignPreview } from '@/lib/design-preview';
import { Capacitor } from '@capacitor/core';
export function CookieConsent() {
  const [open, setOpen] = useState(false); const t = useT();
  useEffect(() => { if (isDesignPreview() || Capacitor.isNativePlatform()) return; try { setOpen(!localStorage.getItem(CONSENT_KEY)); } catch { setOpen(true); } }, []);
  if (!open) return null;
  const choose = (accepted: boolean) => { setAnalyticsConsent(accepted); setOpen(false); };
  return <section aria-label={t('ملفات الارتباط')} className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-lg border border-gold bg-card p-4 shadow-xl">
    <p className="font-bold">{t('ملفات الارتباط')}</p><p className="mt-2 text-sm text-muted-foreground">{t('نستخدم التخزين الضروري لتسجيل الدخول والإعدادات. تحليلات الاستخدام اختيارية ولا تبدأ إلا بموافقتك.')}</p>
    <Link to="/legal" className="mt-2 block text-sm text-primary underline">{t('سياسة الخصوصية')}</Link>
    <div className="mt-3 grid grid-cols-2 gap-2"><Btn variant="outline" onClick={() => choose(false)}>{t('الضرورية فقط')}</Btn><Btn onClick={() => choose(true)}>{t('قبول التحليلات')}</Btn></div>
  </section>;
}
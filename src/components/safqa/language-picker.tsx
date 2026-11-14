import { Languages } from 'lucide-react';
import { setUiPrefs, useUiPrefs } from '@/lib/prefs';
export function LanguagePicker() {
  const { lang } = useUiPrefs();
  return <label className="inline-flex items-center gap-1 text-sm"><Languages aria-hidden className="size-4 text-primary" /><select aria-label="العربية / English / اردو" value={lang} onChange={e => { const value = e.target.value; if (value === 'ar' || value === 'en' || value === 'ur') setUiPrefs({ lang: value }); }} className="h-10 max-w-24 rounded-lg border bg-card px-1 text-foreground"><option value="ar">العربية</option><option value="en">English</option><option value="ur">اردو</option></select></label>;
}
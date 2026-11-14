import { Check, ChevronDown, Globe } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { setUiPrefs, useUiPrefs, type Lang } from '@/lib/prefs';
import { cn } from '@/lib/utils';

const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: 'ar', label: 'العربية', short: 'ع' },
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'ur', label: 'اردو', short: 'اردو' },
];

/** One compact language button; opens a small menu with the three languages. */
export function LanguagePicker({ className }: { className?: string }) {
  const { lang } = useUiPrefs();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', close); document.addEventListener('keydown', close);
    return () => { document.removeEventListener('mousedown', close); document.removeEventListener('keydown', close); };
  }, [open]);
  const current = LANGS.find((l) => l.id === lang) ?? LANGS[0]!;
  return (
    <div ref={box} className={cn('relative shrink-0', className)} data-no-translate>
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label="اللغة · Language · زبان" onClick={() => setOpen((o) => !o)}
        className="press inline-flex h-10 items-center gap-1.5 rounded-full border border-gold/40 bg-card/90 px-3 text-sm font-semibold text-foreground shadow-sm backdrop-blur transition hover:border-gold">
        <Globe aria-hidden className="size-4 text-gold" />
        <span>{current.short}</span>
        <ChevronDown aria-hidden className={cn('size-3.5 text-muted-foreground transition', open && 'rotate-180')} />
      </button>
      {open && (
        <div role="menu" className="anim-drop absolute end-0 top-12 z-50 w-40 overflow-hidden rounded-2xl border border-gold/30 bg-popover p-1 shadow-xl">
          {LANGS.map((l) => (
            <button key={l.id} type="button" role="menuitemradio" aria-checked={l.id === lang} lang={l.id} dir={l.id === 'en' ? 'ltr' : 'rtl'}
              onClick={() => { setUiPrefs({ lang: l.id }); setOpen(false); }}
              className={cn('flex h-11 w-full items-center justify-between gap-2 rounded-xl px-3 text-sm transition hover:bg-muted', l.id === lang && 'bg-gold-soft font-bold text-accent-foreground')}>
              <span>{l.label}</span>{l.id === lang && <Check aria-hidden className="size-4 text-gold" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

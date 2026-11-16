import { useEffect, useId, useState } from 'react';
import logo from '@/assets/safqa-logo-hd.webp';
import { useT } from '@/lib/prefs';
import { TAGLINE_TYPING } from '@/lib/splash';

/** Types the tagline letter by letter, like the welcome typewriter. */
function useTyped(text: string, mode: 'first' | 'short' | 'reduced') {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (mode === 'reduced') { setN(text.length); return; }
    const { start, step } = TAGLINE_TYPING[mode];
    setN(0);
    let iv: ReturnType<typeof setInterval> | undefined;
    const t = setTimeout(() => { let i = 0; iv = setInterval(() => { i += 1; setN(i); if (i >= text.length && iv) clearInterval(iv); }, step); }, start);
    return () => { clearTimeout(t); if (iv) clearInterval(iv); };
  }, [text, mode]);
  return text.slice(0, n);
}

/** Separate SVG layers reuse original pixels, including the metallic texture. */
export function Opening({ mode, leaving }: { mode: 'first' | 'short' | 'reduced'; leaving: boolean }) {
  const id = useId().replace(/:/g, '');
  const tagline = useT()('عقارك يبدأ بطلب');
  const typed = useTyped(tagline, mode);
  return <main className={`safqa-opening safqa-opening-${mode}${leaving ? ' safqa-opening-leaving' : ''}`} aria-label="صفقة SAFQA" dir="rtl">
    {/* A light architectural roof line, drawn only across the top so nothing crosses or sits under the logo. */}
    <svg className="opening-roof" viewBox="0 0 852 400" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <path className="opening-plan" pathLength="1" d="M426 0V70M40 380 426 70 600 209.7V140H650V249.9L812 380M40 380H110M742 380H812" />
      <path className="opening-plan opening-plan-inner" pathLength="1" d="M150 380 426 158 702 380" />
      <circle cx="426" cy="70" r="3.5" /><circle cx="40" cy="380" r="3" /><circle cx="812" cy="380" r="3" />
    </svg>
    <div className="opening-composition">
      <svg className="opening-logo" viewBox="0 0 545 545" role="img" aria-label="شعار صفقة الأصلي">
        <defs>
          <clipPath id={`${id}-left`}><path d="M160 145 215 168 250 160 264 160 241 185 220 214 236 231 279 219 301 245 364 297 328 321 159 318Z" /></clipPath>
          <clipPath id={`${id}-right`}><path d="M242 187 265 157 291 145 327 153 358 165 380 145 380 251 354 264 300 217 279 217 250 229 218 215Z" /></clipPath>
          <clipPath id={`${id}-ar`}><rect x="0" y="330" width="545" height="126" /></clipPath>
          <clipPath id={`${id}-en`}><rect x="0" y="456" width="545" height="89" /></clipPath>
          <mask id={`${id}-house`}><path className="opening-house-draw" pathLength="1" d="M144 168 273 16 400 169V307H353M194 307H143V167M185 124V161M350 74V158M353 43V114" /></mask>
        </defs>
        <g className="opening-hand opening-hand-left"><image href={logo} imageRendering="optimizeQuality" width="545" height="545" clipPath={`url(#${id}-left)`} /></g>
        <g className="opening-hand opening-hand-right"><image href={logo} imageRendering="optimizeQuality" width="545" height="545" clipPath={`url(#${id}-right)`} /></g>
        <image href={logo} imageRendering="optimizeQuality" width="545" height="545" mask={`url(#${id}-house)`} />
        {/* The original completes the symbol exactly after the independent assembly. */}
        <image imageRendering="optimizeQuality" className="opening-symbol-final" href={logo} width="545" height="545" style={{ clipPath: 'inset(0 0 40% 0)' }} />
        <image imageRendering="optimizeQuality" className="opening-name-ar" href={logo} width="545" height="545" clipPath={`url(#${id}-ar)`} />
        <image imageRendering="optimizeQuality" className="opening-name-en" href={logo} width="545" height="545" clipPath={`url(#${id}-en)`} />
      </svg>
      <p className="opening-tagline" aria-label={tagline} data-no-translate>{typed}</p>
    </div>
  </main>;
}
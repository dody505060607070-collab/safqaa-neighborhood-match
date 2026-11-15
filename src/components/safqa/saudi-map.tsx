/* eslint-disable @typescript-eslint/no-explicit-any */
import { Crosshair, Link2, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { embedUrl, keylessEmbedUrl, loadGoogleMaps, managedKeyWorksHere, openInMapsUrl, placeQuery, zoomFor } from '@/lib/maps';
import { isGoogleMapsUrl, parseMapsLink } from '@/lib/maps-link';
import { geocodePlace, resolveMapsLink } from '@/lib/geo.functions';
import { useT, useUiPrefs } from '@/lib/prefs';
import { cn } from '@/lib/utils';

/** "keyed" = free managed key works on this address; "keyless" = key-free Google embed (custom domain, preview). */
function useMapMode() {
  const [mode, setMode] = useState<'keyed' | 'keyless' | null>(null);
  useEffect(() => setMode(managedKeyWorksHere() ? 'keyed' : 'keyless'), []);
  return mode;
}

/** Real Google map that follows the chosen region → city → district. */
export function PlaceMap({ region, city, district, className }: { region?: string | undefined; city?: string | undefined; district?: string | undefined; className?: string }) {
  const mode = useMapMode();
  const { lang } = useUiPrefs();
  const t = useT();
  if (mode === null) return <div className={cn('animate-pulse rounded-[26px] bg-muted h-64', className)} />;
  const label = district ? `${t('حي')} ${district} · ${city}` : city ? `${city} · ${region}` : region ?? t('المملكة العربية السعودية');
  const p = { region, city, district };
  return (
    <div className={cn('relative overflow-hidden rounded-[26px] border border-gold/30', className)}>
      <iframe key={placeQuery(p) + mode} title={t('خريطة الموقع')} src={mode === 'keyed' ? embedUrl(p, lang) : keylessEmbedUrl(placeQuery(p), zoomFor(p), lang)} className="anim-fade-up h-64 w-full border-0 md:h-80" loading="lazy" referrerPolicy={mode === 'keyed' ? 'strict-origin-when-cross-origin' : 'no-referrer'} allowFullScreen />
      <span data-user-content className="pointer-events-none absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-card/95 px-3 py-1 text-xs font-semibold shadow"><MapPin className="size-3.5 text-gold" />{label}</span>
    </div>
  );
}

/** Office location picker: tap/drag the pin (where the free key works), use current location, or paste a Google Maps link. */
export function LocationPicker({ lat, lng, onChange, focus, className }: { lat: number | null; lng: number | null; onChange: (lat: number, lng: number) => void; focus?: string; className?: string }) {
  const mode = useMapMode();
  const { lang } = useUiPrefs();
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const marker = useRef<any>(null);
  const change = useRef(onChange); change.current = onChange;
  const [failed, setFailed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState('');
  const [link, setLink] = useState('');
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkMsg, setLinkMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const interactive = mode === 'keyed' && !failed;
  const has = lat !== null && lng !== null;

  useEffect(() => {
    if (!interactive || !box.current) return;
    let alive = true;
    const onFail = () => setFailed(true);
    window.addEventListener('safqa-maps-auth-failed', onFail);
    loadGoogleMaps(lang).then((gm) => {
      if (!alive || !box.current) return;
      const m = new gm.Map(box.current, { center: has ? { lat, lng } : { lat: 23.9, lng: 45.1 }, zoom: has ? 15 : 5, clickableIcons: false, streetViewControl: false, mapTypeControl: false, fullscreenControl: false, gestureHandling: 'greedy' });
      map.current = m;
      const mk = new gm.Marker({ map: m, draggable: true, visible: has, ...(has ? { position: { lat, lng } } : {}) });
      marker.current = mk;
      const set = (p: any) => { const la = p.lat(), ln = p.lng(); mk.setPosition({ lat: la, lng: ln }); mk.setVisible(true); change.current(Number(la.toFixed(6)), Number(ln.toFixed(6))); };
      m.addListener('click', (e: any) => e.latLng && set(e.latLng));
      mk.addListener('dragend', (e: any) => e.latLng && set(e.latLng));
    }).catch(() => setFailed(true));
    return () => { alive = false; window.removeEventListener('safqa-maps-auth-failed', onFail); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive]);

  // Keep the pin in sync when coordinates are typed, pasted or located.
  useEffect(() => {
    if (!map.current || !marker.current || lat === null || lng === null) return;
    marker.current.setPosition({ lat, lng }); marker.current.setVisible(true); map.current.panTo({ lat, lng });
  }, [lat, lng]);

  // Jump to the chosen city (only when no pin is set yet).
  useEffect(() => {
    if (!interactive || lat !== null) return;
    let alive = true;
    Promise.all([geocodePlace({ data: { query: focus || 'المملكة العربية السعودية' } }), loadGoogleMaps(lang)])
      .then(([r]) => { if (alive && r.location && map.current) { map.current.panTo(r.location); map.current.setZoom(focus ? 12 : 5); } })
      .catch(() => undefined);
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [interactive, focus]);

  const locate = () => {
    if (!navigator.geolocation) return setNote(t('المتصفح لا يدعم تحديد الموقع'));
    setLocating(true); setNote('');
    navigator.geolocation.getCurrentPosition((p) => {
      setLocating(false);
      const la = Number(p.coords.latitude.toFixed(6)), ln = Number(p.coords.longitude.toFixed(6));
      onChange(la, ln); map.current?.setZoom(16);
    }, () => { setLocating(false); setNote(t('لم نتمكن من تحديد موقعك؛ الصق رابط الموقع من خرائط Google بدلًا من ذلك')); }, { enableHighAccuracy: true, timeout: 10000 });
  };

  const applyLink = async (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    setLinkMsg(null);
    const local = parseMapsLink(text);
    if (local) { onChange(local.lat, local.lng); map.current?.setZoom(16); setLinkMsg({ ok: true, text: t('تم تحديد موقع المكتب من الرابط') }); return; }
    const url = text.match(/https:\/\/\S+/)?.[0] ?? text;
    if (!isGoogleMapsUrl(url)) { setLinkMsg({ ok: false, text: t('الصق رابطًا من خرائط Google') }); return; }
    setLinkBusy(true);
    try {
      const r = await resolveMapsLink({ data: { url } });
      if (r.location) { onChange(r.location.lat, r.location.lng); map.current?.setZoom(16); setLinkMsg({ ok: true, text: t('تم تحديد موقع المكتب من الرابط') }); }
      else setLinkMsg({ ok: false, text: t('لم نجد موقعًا في هذا الرابط؛ افتح موقع المكتب في خرائط Google واضغط «مشاركة» ثم انسخ الرابط') });
    } catch (e) { setLinkMsg({ ok: false, text: e instanceof Error ? e.message : t('تعذّر قراءة الرابط') }); }
    finally { setLinkBusy(false); }
  };

  if (mode === null) return <div className={cn('animate-pulse rounded-[26px] bg-muted h-72', className)} />;
  return (
    <div className={cn('space-y-2', className)}>
      <div className="relative overflow-hidden rounded-[26px] border border-gold/30">
        {interactive
          ? <div ref={box} className="h-72 w-full md:h-80" role="application" aria-label={t('خريطة اختيار موقع المكتب')} />
          : <iframe key={has ? `${lat},${lng}` : focus ?? ''} title={t('خريطة موقع المكتب')} src={keylessEmbedUrl(has ? { lat: lat as number, lng: lng as number } : (focus || 'المملكة العربية السعودية'), has ? 16 : focus ? 12 : 5, lang)} className="h-72 w-full border-0 md:h-80" loading="lazy" referrerPolicy="no-referrer" allowFullScreen />}
        <button type="button" onClick={locate} disabled={locating} className="press absolute bottom-3 start-3 inline-flex h-10 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold shadow-lg disabled:opacity-60"><Crosshair className="size-4 text-gold" />{locating ? t('جارٍ التحديد...') : t('موقعي الحالي')}</button>
      </div>
      <p className="text-xs text-muted-foreground">{interactive ? t('اضغط على مكان مكتبك في الخريطة أو اسحب الدبوس لضبطه، أو الصق رابط الموقع.') : t('استخدم «موقعي الحالي» وأنت في المكتب، أو الصق رابط موقع المكتب من خرائط Google.')}</p>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-gold" />
          <input value={link} onChange={(e) => setLink(e.target.value)} onPaste={(e) => { const v = e.clipboardData.getData('text'); if (v) { e.preventDefault(); setLink(v); void applyLink(v); } }} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); void applyLink(link); } }} dir="ltr" inputMode="url" placeholder="https://maps.app.goo.gl/…" aria-label={t('رابط موقع المكتب من خرائط Google')} className="h-12 w-full rounded-xl border bg-card ps-9 pe-3 text-sm" />
        </div>
        <button type="button" onClick={() => void applyLink(link)} disabled={linkBusy || !link.trim()} className="press h-12 shrink-0 rounded-xl border border-gold/50 px-4 text-sm font-semibold disabled:opacity-50">{linkBusy ? t('جارٍ القراءة...') : t('تحديد من الرابط')}</button>
      </div>
      {linkMsg && <p role="status" className={cn('text-xs', linkMsg.ok ? 'text-success' : 'text-destructive')}>{linkMsg.text}</p>}
      {note && <p className="text-xs text-destructive">{note}</p>}
      {has && <a href={openInMapsUrl(lat as number, lng as number)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-gold underline-offset-4 hover:underline"><MapPin className="size-3.5" />{t('افتح الموقع في خرائط Google للتأكد')}</a>}
    </div>
  );
}

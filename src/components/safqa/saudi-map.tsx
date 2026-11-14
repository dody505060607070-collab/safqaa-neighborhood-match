/* eslint-disable @typescript-eslint/no-explicit-any */
import { Crosshair, MapPin } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { embedUrl, loadGoogleMaps, mapsAllowedHere, placeQuery } from '@/lib/maps';
import { geocodePlace } from '@/lib/geo.functions';
import { useT, useUiPrefs } from '@/lib/prefs';
import { cn } from '@/lib/utils';

function useMapsReady() {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => setOk(mapsAllowedHere()), []);
  return ok;
}
function Unavailable({ className, text }: { className?: string; text: string }) {
  return <div className={cn('grid place-items-center rounded-[18px] border border-dashed border-gold/40 bg-muted/40 p-6 text-center text-sm text-muted-foreground', className)}><MapPin className="mb-2 size-6 text-gold" />{text}</div>;
}

/** Real Google map that follows the chosen region → city → district. */
export function PlaceMap({ region, city, district, className }: { region?: string | undefined; city?: string | undefined; district?: string | undefined; className?: string }) {
  const ok = useMapsReady();
  const { lang } = useUiPrefs();
  const t = useT();
  if (ok === null) return <div className={cn('skeleton h-64', className)} />;
  if (!ok) return <Unavailable className={cn('h-64', className)} text={t('الخريطة تظهر في النسخة المنشورة من الموقع')} />;
  const label = district ? `${t('حي')} ${district} · ${city}` : city ? `${city} · ${region}` : region ?? t('المملكة العربية السعودية');
  return (
    <div className={cn('relative overflow-hidden rounded-[18px] border border-gold/30', className)}>
      <iframe key={placeQuery({ region, city, district })} title={t('خريطة الموقع')} src={embedUrl({ region, city, district }, lang)} className="anim-fade-up h-64 w-full border-0 md:h-80" loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
      <span data-user-content className="pointer-events-none absolute start-2 top-2 inline-flex items-center gap-1 rounded-full bg-card/95 px-3 py-1 text-xs font-semibold shadow"><MapPin className="size-3.5 text-gold" />{label}</span>
    </div>
  );
}

/** Office location picker: tap the map or drag the pin; the map jumps to the chosen city. */
export function LocationPicker({ lat, lng, onChange, focus, className }: { lat: number | null; lng: number | null; onChange: (lat: number, lng: number) => void; focus?: string; className?: string }) {
  const ok = useMapsReady();
  const { lang } = useUiPrefs();
  const t = useT();
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const marker = useRef<any>(null);
  const change = useRef(onChange); change.current = onChange;
  const [failed, setFailed] = useState(false);
  const [locating, setLocating] = useState(false);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!ok || !box.current) return;
    let alive = true;
    const onFail = () => setFailed(true);
    window.addEventListener('safqa-maps-auth-failed', onFail);
    loadGoogleMaps(lang).then((gm) => {
      if (!alive || !box.current) return;
      const has = lat !== null && lng !== null;
      const m = new gm.Map(box.current, { center: has ? { lat, lng } : { lat: 0, lng: 0 }, zoom: has ? 15 : 5, clickableIcons: false, streetViewControl: false, mapTypeControl: false, fullscreenControl: false, gestureHandling: 'greedy' });
      map.current = m;
      if (!has) new gm.Geocoder ? fitSaudi(m) : undefined;
      const mk = new gm.Marker({ map: m, draggable: true, visible: has, ...(has ? { position: { lat, lng } } : {}) });
      marker.current = mk;
      const set = (p: any) => { const la = p.lat(), ln = p.lng(); mk.setPosition({ lat: la, lng: ln }); mk.setVisible(true); change.current(Number(la.toFixed(6)), Number(ln.toFixed(6))); };
      m.addListener('click', (e: any) => e.latLng && set(e.latLng));
      mk.addListener('dragend', (e: any) => e.latLng && set(e.latLng));
    }).catch(() => setFailed(true));
    return () => { alive = false; window.removeEventListener('safqa-maps-auth-failed', onFail); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok]);

  // Keep the pin in sync when coordinates are typed by hand.
  useEffect(() => {
    if (!map.current || !marker.current || lat === null || lng === null) return;
    marker.current.setPosition({ lat, lng }); marker.current.setVisible(true);
  }, [lat, lng]);

  // Jump to the chosen city (only when no pin is set yet).
  useEffect(() => {
    if (!ok || !focus || lat !== null) return;
    let alive = true;
    geocodePlace({ data: { query: focus } }).then((r) => { if (alive && r.location && map.current) { map.current.panTo(r.location); map.current.setZoom(12); } }).catch(() => undefined);
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ok, focus]);

  const locate = () => {
    if (!navigator.geolocation) return setNote(t('المتصفح لا يدعم تحديد الموقع'));
    setLocating(true); setNote('');
    navigator.geolocation.getCurrentPosition((p) => {
      setLocating(false);
      const la = Number(p.coords.latitude.toFixed(6)), ln = Number(p.coords.longitude.toFixed(6));
      onChange(la, ln); map.current?.panTo({ lat: la, lng: ln }); map.current?.setZoom(16);
    }, () => { setLocating(false); setNote(t('لم نتمكن من تحديد موقعك؛ اضغط على الخريطة بدلًا من ذلك')); }, { enableHighAccuracy: true, timeout: 10000 });
  };

  if (ok === null) return <div className={cn('skeleton h-72', className)} />;
  if (!ok || failed) return <Unavailable className={cn('h-40', className)} text={t('الخريطة غير متاحة هنا؛ أدخل خط العرض والطول يدويًا')} />;
  return (
    <div className={cn('space-y-2', className)}>
      <div className="relative overflow-hidden rounded-[18px] border border-gold/30">
        <div ref={box} className="h-72 w-full md:h-80" role="application" aria-label={t('خريطة اختيار موقع المكتب')} />
        <button type="button" onClick={locate} disabled={locating} className="press absolute bottom-3 start-3 inline-flex h-10 items-center gap-2 rounded-full bg-card px-4 text-sm font-semibold shadow-lg disabled:opacity-60"><Crosshair className="size-4 text-gold" />{locating ? t('جارٍ التحديد...') : t('موقعي الحالي')}</button>
      </div>
      <p className="text-xs text-muted-foreground">{t('اضغط على مكان مكتبك في الخريطة أو اسحب الدبوس لضبطه.')}</p>
      {note && <p className="text-xs text-destructive">{note}</p>}
    </div>
  );
}
function fitSaudi(m: any) {
  const gm = (window as any).google.maps;
  new gm.Geocoder();
  void m;
}

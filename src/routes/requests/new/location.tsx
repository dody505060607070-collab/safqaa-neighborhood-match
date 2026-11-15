import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, MapPin, Search } from "lucide-react";
import { useState } from "react";
import { Chip, Sheet, Btn } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { useRegions } from "@/lib/regions";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";
import { useT } from '@/lib/prefs';
import { PlaceMap } from "@/components/safqa/saudi-map";

export const Route = createFileRoute("/requests/new/location")({ head: () => seo("الموقع", "اختر المنطقة ثم المدينة ثم الأحياء."), component: Step });
function Step() {
  const t = useT();
  const REGIONS = useRegions();
  const [cityQuery, setCityQuery] = useState('');
  const { draft } = useApp();
  const [open, setOpen] = useState(false);
  // The region list stays folded behind a single "choose region" button until tapped.
  const [regionsOpen, setRegionsOpen] = useState(false);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof draft>) => setState((s) => ({ draft: { ...s.draft, ...p } }));
  const cities = draft.region ? Object.keys(REGIONS[draft.region] ?? {}) : [];
  const districts = draft.region && draft.city ? REGIONS[draft.region]?.[draft.city] ?? [] : [];
  const toggle = (d: string) => up({ districts: draft.districts.includes(d) ? draft.districts.filter((x) => x !== d) : [...draft.districts, d], allDistricts: false });
  return (
    <WizardShell step={2} title="الموقع" sub="حدد موقع العقار المطلوب بدقة للحصول على عروض أكثر ملاءمة" back="/requests/new/type" next="/requests/new/specs"
      onNext={() => { if (!draft.city || (!draft.allDistricts && draft.districts.length === 0)) { setErr("اختر المدينة وحيًا واحدًا على الأقل أو كل الأحياء"); return false; } return true; }}>
      <button type="button" aria-expanded={regionsOpen} aria-controls="region-list" onClick={() => setRegionsOpen((v) => !v)}
        className={`press flex min-h-14 w-full items-center gap-3 rounded-[24px] border bg-card px-4 text-start transition-colors ${regionsOpen || draft.region ? "border-gold" : "hover:border-gold/50"}`}>
        <MapPin className="size-5 shrink-0 text-gold" />
        <span className="min-w-0 flex-1"><span className="block font-semibold">{draft.region ? t(draft.region) : t("اختيار المنطقة")}</span>{draft.region && <span className="block text-xs text-muted-foreground">{t("اضغط لتغيير المنطقة")}</span>}</span>
        <ChevronDown className={`size-5 shrink-0 text-muted-foreground transition-transform duration-300 ${regionsOpen ? "rotate-180" : ""}`} />
      </button>
      <div id="region-list" className="safqa-collapse" data-open={regionsOpen} inert={!regionsOpen}>
        <div><div className="flex flex-wrap gap-2 pb-1 pt-1">{Object.keys(REGIONS).map((r) => <Chip key={r} active={draft.region === r} onClick={() => { up({ region: r, city: undefined, districts: [] } as never); setRegionsOpen(false); }}>{r}</Chip>)}</div></div>
      </div>
      {cities.length > 0 && <><h3 className="font-semibold">المدينة</h3>
        <input value={cityQuery} onChange={e => setCityQuery(e.target.value)} placeholder="ابحث عن مدينة أو قرية" aria-label="بحث المدن" className="h-12 w-full rounded-xl border bg-card px-4" />
        <div className="flex max-h-60 flex-wrap gap-2 overflow-y-auto">{cities.filter(c => c.includes(cityQuery) || t(c).toLocaleLowerCase().includes(cityQuery.toLocaleLowerCase())).map((c) => <Chip key={c} active={draft.city === c} onClick={() => up({ city: c, districts: [], allDistricts: false })}>{c}</Chip>)}</div></>}
      {draft.city && <>
        <h3 className="font-semibold">الأحياء</h3>
        <Btn variant="outline" onClick={() => setOpen(true)} className="justify-start gap-2 px-4 text-muted-foreground"><Search className="size-5" />{t('ابحث واختر الأحياء')}</Btn>
        <div className="flex flex-wrap gap-2">
          <Chip active={!!draft.allDistricts} onClick={() => up({ allDistricts: !draft.allDistricts, districts: [] })}>{t('كل أحياء')} {t(draft.city)}</Chip>
          {draft.districts.map((d) => <Chip key={d} active onClick={() => toggle(d)}>{t('حي')} {t(d)}</Chip>)}
        </div>
      </>}
      <PlaceMap region={draft.region} city={draft.city} district={draft.allDistricts ? undefined : draft.districts[draft.districts.length - 1]} />
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <Sheet open={open} onClose={() => setOpen(false)} title="اختر الأحياء">
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن حي" className="mb-3 h-12 w-full rounded-[22px] border px-4 outline-none focus:border-gold" />
        <div className="flex flex-wrap gap-2">{districts.filter((d) => d.includes(q)).map((d) => <Chip key={d} active={draft.districts.includes(d)} onClick={() => toggle(d)}>{d}</Chip>)}</div>
        {districts.filter((d) => d.includes(q)).length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">لا توجد نتائج</p>}
        <Btn className="mt-6" onClick={() => setOpen(false)}>تم ({draft.districts.length})</Btn>
      </Sheet>
    </WizardShell>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";
import { Chip, Sheet, Btn } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { useCatalog } from "@/lib/data";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";
import { useT } from '@/lib/prefs';

export const Route = createFileRoute("/requests/new/location")({ head: () => seo("الموقع", "اختر المنطقة ثم المدينة ثم الأحياء."), component: Step });
function Step() {
  const t = useT();
  const { regions: REGIONS } = useCatalog();
  const [cityQuery, setCityQuery] = useState('');
  const { draft } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof draft>) => setState((s) => ({ draft: { ...s.draft, ...p } }));
  const cities = draft.region ? Object.keys(REGIONS[draft.region] ?? {}) : [];
  const districts = draft.region && draft.city ? REGIONS[draft.region]?.[draft.city] ?? [] : [];
  const toggle = (d: string) => up({ districts: draft.districts.includes(d) ? draft.districts.filter((x) => x !== d) : [...draft.districts, d], allDistricts: false });
  return (
    <WizardShell step={2} title="الموقع" sub="حدد موقع العقار المطلوب بدقة للحصول على عروض أكثر ملاءمة" back="/requests/new/type" next="/requests/new/specs"
      onNext={() => { if (!draft.city || (!draft.allDistricts && draft.districts.length === 0)) { setErr("اختر المدينة وحيًا واحدًا على الأقل أو كل الأحياء"); return false; } return true; }}>
      <h3 className="font-semibold">المنطقة</h3>
      <div className="flex flex-wrap gap-2">{Object.keys(REGIONS).map((r) => <Chip key={r} active={draft.region === r} onClick={() => up({ region: r, city: undefined, districts: [] } as never)}>{r}</Chip>)}</div>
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
      {draft.city && (
        <div className="relative h-44 overflow-hidden rounded-[18px] border bg-muted" aria-hidden>
          <svg viewBox="0 0 300 160" className="absolute inset-0 h-full w-full text-border">
            {Array.from({ length: 12 }, (_, i) => <line key={"h" + i} x1="0" x2="300" y1={i * 14} y2={i * 14 + 6} stroke="currentColor" />)}
            {Array.from({ length: 22 }, (_, i) => <line key={"v" + i} y1="0" y2="160" x1={i * 14} x2={i * 14 - 8} stroke="currentColor" />)}
            <path d="M0 120 C80 90 160 140 300 60" stroke="var(--gold)" strokeWidth="4" fill="none" opacity=".5" />
          </svg>
          {(draft.allDistricts ? ["كل الأحياء"] : draft.districts).slice(0, 3).map((d, i) => (
            <span key={d} className="anim-pop absolute grid place-items-center rounded-[22px] border-2 border-gold bg-gold-soft/80 px-4 py-3 text-sm font-bold" style={{ insetInlineStart: `${12 + i * 30}%`, top: `${18 + (i % 2) * 34}%`, animationDelay: `${i * 150}ms` }}>{d === "كل الأحياء" ? d : "حي " + d}</span>))}
          <span className="anim-float absolute start-1/2 top-1/3 size-6 rounded-full rounded-ee-none bg-primary shadow-lg [transform:rotate(45deg)]" />
          <span className="absolute bottom-2 start-2 rounded-full bg-card/90 px-2 py-0.5 text-[10px] text-muted-foreground">خريطة توضيحية</span>
        </div>
      )}
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <Sheet open={open} onClose={() => setOpen(false)} title="اختر الأحياء">
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="ابحث عن حي" className="mb-3 h-12 w-full rounded-[12px] border px-4 outline-none focus:border-gold" />
        <div className="flex flex-wrap gap-2">{districts.filter((d) => d.includes(q)).map((d) => <Chip key={d} active={draft.districts.includes(d)} onClick={() => toggle(d)}>{d}</Chip>)}</div>
        {districts.filter((d) => d.includes(q)).length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">لا توجد نتائج</p>}
        <Btn className="mt-6" onClick={() => setOpen(false)}>تم ({draft.districts.length})</Btn>
      </Sheet>
    </WizardShell>
  );
}

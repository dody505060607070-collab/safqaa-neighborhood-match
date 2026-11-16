import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo, useState } from "react";
import { Chip, Sheet, Btn } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { PinsMap } from "@/components/safqa/pins-map";
import { useRegions } from "@/lib/regions";
import { SERVICE_CITIES, serviceDistricts } from "@/lib/service-area";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";
import { useT } from '@/lib/prefs';

export const Route = createFileRoute("/requests/new/location")({ head: () => seo("الموقع", "اختر المدينة ثم الأحياء."), component: Step });
function Step() {
  const t = useT();
  const REGIONS = useRegions();
  const { draft } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof draft>) => { setErr(""); setState((s) => ({ draft: { ...s.draft, ...p } })); };
  // A city from an older draft (outside the service area) is treated as not chosen.
  const city = (SERVICE_CITIES as readonly string[]).includes(draft.city ?? "") ? draft.city : undefined;
  const districts = useMemo(() => (city ? serviceDistricts(REGIONS, city) : []), [REGIONS, city]);
  const town = (name: string) => districts.find((d) => d.name === name)?.town ?? city ?? "";
  const toggle = (d: string) => up({ districts: draft.districts.includes(d) ? draft.districts.filter((x) => x !== d) : [...draft.districts, d], allDistricts: false });
  const shown = districts.filter((d) => d.name.includes(q) || t(d.name).toLocaleLowerCase().includes(q.toLocaleLowerCase()));
  const pins = draft.allDistricts ? [] : draft.districts.map((d) => ({ label: d, query: `حي ${d.replace(/ \(.*\)$/, "")}، ${town(d)}، السعودية` }));
  return (
    <WizardShell step={2} title="الموقع" back="/requests/new/type" next="/requests/new/specs"
      onNext={() => { if (!city || (!draft.allDistricts && draft.districts.length === 0)) { setErr("اختر المدينة وحيًا واحدًا على الأقل أو كل الأحياء"); return false; } return true; }}>
      <section>
        <h3 className="mb-1.5 text-sm font-semibold text-muted-foreground">{t("المدينة")}</h3>
        <div role="radiogroup" aria-label={t("المدينة")} className="grid grid-cols-2 gap-2">
          {SERVICE_CITIES.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={city === c} onClick={() => up({ region: c, city: c, districts: [], allDistricts: false })}
              className={`press min-h-12 rounded-[22px] border bg-card text-sm font-semibold transition-colors ${city === c ? "premium-tile-active border-gold" : "hover:border-gold/50"}`}>{t(c)}</button>
          ))}
        </div>
      </section>
      {city && <section className="space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground">{t("الأحياء")}</h3>
        <Btn variant="outline" onClick={() => setOpen(true)} className="min-h-11 justify-start gap-2 px-4 text-muted-foreground"><Search className="size-5" />{t('ابحث واختر الأحياء')}</Btn>
        <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto">
          <Chip active={!!draft.allDistricts} onClick={() => up({ allDistricts: !draft.allDistricts, districts: [] })}>{t('كل أحياء')} {t(city)}</Chip>
          {draft.districts.map((d) => <Chip key={d} active onClick={() => toggle(d)}>{t('حي')} {t(d)}</Chip>)}
        </div>
      </section>}
      {city && <PinsMap city={city} pins={pins} />}
      {err && <p role="alert" className="text-sm text-destructive">{t(err)}</p>}
      <Sheet open={open} onClose={() => setOpen(false)} title={`${t("أحياء")} ${t(city ?? "")}`}>
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ابحث عن حي")} className="mb-3 h-12 w-full rounded-[22px] border px-4 outline-none focus:border-gold" />
        <div className="flex flex-wrap gap-2">{shown.slice(0, 300).map((d) => <Chip key={d.name} active={draft.districts.includes(d.name)} onClick={() => toggle(d.name)}>{d.name}</Chip>)}</div>
        {shown.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">{t("لا توجد نتائج")}</p>}
        <Btn className="mt-6" onClick={() => setOpen(false)}>{t("تم")} ({draft.districts.length})</Btn>
      </Sheet>
    </WizardShell>
  );
}

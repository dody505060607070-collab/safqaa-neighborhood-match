import { createFileRoute } from "@tanstack/react-router";
import { ChevronDown, Search } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Chip } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { PinsMap } from "@/components/safqa/pins-map";
import { useRegions } from "@/lib/regions";
import { SERVICE_CITIES, serviceDistricts } from "@/lib/service-area";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";
import { useT } from '@/lib/prefs';

export const Route = createFileRoute("/requests/new/location")({ head: () => seo("الموقع", "اختر المنطقة ثم المدينة والأحياء."), component: Step });

type FoldId = "city" | "town" | "districts";
/** A row that opens with its arrow to show the choices underneath. */
function Fold({ label, value, open, onToggle, disabled, children }: { label: string; value: string; open: boolean; onToggle: () => void; disabled?: boolean; children: ReactNode }) {
  const t = useT();
  return (
    <section className="rounded-[22px] border bg-card">
      <button type="button" aria-expanded={open} disabled={disabled} onClick={onToggle} className="safqa-fold-btn press flex min-h-14 w-full items-center gap-3 px-4 text-start disabled:opacity-50">
        <span className="min-w-0 flex-1"><span className="block text-xs text-muted-foreground">{t(label)}</span><span className="block truncate font-semibold">{value}</span></span>
        <span className="grid size-9 shrink-0 place-items-center rounded-full border border-gold/40"><ChevronDown className="safqa-fold-chevron size-5 text-gold" /></span>
      </button>
      <div className="safqa-collapse" data-open={open}><div><div className="px-4 pb-4 pt-1">{children}</div></div></div>
    </section>
  );
}

function Step() {
  const t = useT();
  const REGIONS = useRegions();
  const { draft } = useApp();
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof draft>) => { setErr(""); setState((s) => ({ draft: { ...s.draft, ...p } })); };
  // A city from an older draft (outside the service area) is treated as not chosen.
  const city = (SERVICE_CITIES as readonly string[]).includes(draft.city ?? "") ? draft.city : undefined;
  const [open, setOpen] = useState<FoldId | null>(city ? "districts" : "city");
  const districts = useMemo(() => (city ? serviceDistricts(REGIONS, city) : []), [REGIONS, city]);
  const townOf = (name: string) => districts.find((d) => d.name === name)?.town ?? city ?? "";
  // Qassim has several towns (Buraidah, Unaizah, Ar Rass...): pick the town, then its neighbourhoods.
  const towns = useMemo(() => [...new Set(districts.map((d) => d.town))], [districts]);
  const needTown = towns.length > 1;
  const [town, setTown] = useState("");
  useEffect(() => { if (needTown && !town && draft.districts[0]) setTown(townOf(draft.districts[0])); }, [needTown, districts]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = needTown ? (town ? districts.filter((d) => d.town === town) : []) : districts;
  const shown = list.filter((d) => d.name.includes(q) || t(d.name).toLocaleLowerCase().includes(q.toLocaleLowerCase()));
  const toggle = (d: string) => up({ districts: draft.districts.includes(d) ? draft.districts.filter((x) => x !== d) : [...draft.districts, d], allDistricts: false });
  const pins = draft.allDistricts ? [] : draft.districts.map((d) => ({ label: d, name: d.replace(/ \(.*\)$/, ""), town: townOf(d) }));
  const flip = (id: FoldId) => setOpen((o) => (o === id ? null : id));
  const districtsValue = draft.allDistricts ? `${t("كل أحياء")} ${t(city ?? "")}` : draft.districts.length ? `${draft.districts.length} ${t("حي مختار")}` : t("اختر الأحياء");
  return (
    <WizardShell step={2} title="الموقع" back="/requests/new/type" next="/requests/new/specs"
      onNext={() => { if (!city || (!draft.allDistricts && draft.districts.length === 0)) { setErr("اختر المنطقة وحيًا واحدًا على الأقل أو كل الأحياء"); return false; } return true; }}>
      <PinsMap city={city} town={town || undefined} pins={pins} />
      <Fold label="المنطقة" value={city ? t(city) : t("اختر المنطقة")} open={open === "city"} onToggle={() => flip("city")}>
        <div role="radiogroup" aria-label={t("المنطقة")} className="grid grid-cols-2 gap-2">
          {SERVICE_CITIES.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={city === c}
              onClick={() => { if (c !== city) { up({ region: c, city: c, districts: [], allDistricts: false }); setTown(""); setQ(""); } setOpen(c === "القصيم" ? "town" : "districts"); }}
              className={`press min-h-12 rounded-[22px] border bg-background text-sm font-semibold transition-colors ${city === c ? "premium-tile-active border-gold" : "hover:border-gold/50"}`}>{t(c)}</button>
          ))}
        </div>
      </Fold>
      {city && needTown && <Fold label="المدينة" value={town ? t(town) : t("اختر المدينة")} open={open === "town"} onToggle={() => flip("town")}>
        <div className="flex flex-wrap gap-2">{towns.map((x) => <Chip key={x} active={town === x} onClick={() => { setTown(x); setQ(""); setOpen("districts"); }}>{t(x)}</Chip>)}</div>
      </Fold>}
      {city && <Fold label="الأحياء" value={districtsValue} open={open === "districts"} onToggle={() => flip("districts")} disabled={needTown && !town && !draft.allDistricts}>
        <div className="space-y-3">
          <label className="flex h-11 items-center gap-2 rounded-[22px] border bg-background px-4 focus-within:border-gold">
            <Search className="size-4 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("ابحث عن حي")} className="min-w-0 flex-1 bg-transparent outline-none" />
          </label>
          <div className="flex max-h-56 flex-wrap gap-2 overflow-y-auto">
            <Chip active={!!draft.allDistricts} onClick={() => up({ allDistricts: !draft.allDistricts, districts: [] })}>{t('كل أحياء')} {t(city)}</Chip>
            {shown.slice(0, 300).map((d) => <Chip key={d.name} active={draft.districts.includes(d.name)} onClick={() => toggle(d.name)}>{d.name}</Chip>)}
          </div>
          {shown.length === 0 && <p className="py-2 text-center text-sm text-muted-foreground">{t("لا توجد نتائج")}</p>}
        </div>
      </Fold>}
      {draft.districts.length > 0 && <div className="flex flex-wrap gap-2">
        {draft.districts.map((d) => <Chip key={d} active onClick={() => toggle(d)}>{t('حي')} {t(d)}</Chip>)}
      </div>}
      {err && <p role="alert" className="text-sm text-destructive">{t(err)}</p>}
    </WizardShell>
  );
}

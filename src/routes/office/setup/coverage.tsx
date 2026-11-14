import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, Chip, Footer, MobileFrame, Steps, TopBar } from "@/components/safqa/ui";
import { useCatalog } from "@/lib/data";
import { useRegions } from "@/lib/regions";
import { seo } from "@/lib/seo";
import { saveOfficeProfile, setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/setup/coverage")({ head: () => seo("نطاق الخدمة", "المدن والأحياء وأنواع العقار التي تخدمها."), component: () => <RequireAuth role="office"><Coverage /></RequireAuth> });
function Coverage() {
  const { types: TYPES } = useCatalog();
  const REGIONS = useRegions();
  const CITIES = useMemo(() => [...new Map(Object.values(REGIONS).flatMap(c => Object.entries(c))).entries()], [REGIONS]);
  const [cityQuery, setCityQuery] = useState('');
  const { office, cloudUser } = useApp();
  const nav = useNavigate();
  const [cov, setCov] = useState(office.coverage);
  const [types, setTypes] = useState<string[]>(office.types);
  const [purposes, setPurposes] = useState<string[]>(office.purposes);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const editing = office.status !== "none";
  const tog = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const toggleCity = (c: string) => setCov(cov.some((x) => x.city === c) ? cov.filter((x) => x.city !== c) : [...cov, { city: c, districts: "all" }]);
  const toggleDistrict = (c: string, d: string, all: string[]) => setCov(cov.map((x) => {
    if (x.city !== c) return x;
    const cur = x.districts === "all" ? [] : x.districts;
    const next = tog(cur, d);
    return { ...x, districts: next.length === all.length ? "all" : next };
  }));
  const submit = async () => {
    if (loading) return;
    if (!cov.length || !types.length || !purposes.length) return setErr("اختر مدينة ونوع عقار وغرضًا واحدًا على الأقل");
    if (cov.some((c) => c.districts !== "all" && c.districts.length === 0)) return setErr("اختر حيًا لكل مدينة أو كل الأحياء");
    setLoading(true); setErr('');
    const next = { ...office, coverage: cov, types, purposes, status: office.status === 'none' || office.status === 'needs_info' ? 'pending' as const : office.status };
    try {
      if (cloudUser) await saveOfficeProfile(next);
      else setState(() => ({ office: next }));
      await nav({ to: editing && next.status === 'approved' ? '/office/home' : '/office/verification' });
    } catch (e) { setErr(e instanceof Error ? e.message : 'تعذّر إرسال المكتب'); }
    finally { setLoading(false); }
  };
  return (
    <MobileFrame>
      <TopBar title="نطاق الخدمة" />{!editing && <Steps step={3} total={3} />}
      <Body className="pt-4">
        <h3 className="font-semibold">المدن</h3>
        <input value={cityQuery} onChange={e => setCityQuery(e.target.value)} placeholder="ابحث عن مدينة أو قرية" aria-label="بحث المدن" className="h-12 w-full rounded-xl border bg-card px-4" />
        <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto">{CITIES.filter(([c]) => c.includes(cityQuery)).map(([c]) => <Chip key={c} active={cov.some((x) => x.city === c)} onClick={() => toggleCity(c)}>{c}</Chip>)}</div>
        {cov.map((c) => { const all = CITIES.find(([n]) => n === c.city)?.[1] ?? []; return (
          <Card key={c.city} className="space-y-2"><p className="font-semibold">أحياء {c.city}</p>
            <div className="flex flex-wrap gap-2">
              <Chip active={c.districts === "all"} onClick={() => setCov(cov.map((x) => (x.city === c.city ? { ...x, districts: x.districts === "all" ? [] : "all" } : x)))}>كل الأحياء</Chip>
              {all.map((d) => <Chip key={d} active={c.districts !== "all" && c.districts.includes(d)} onClick={() => toggleDistrict(c.city, d, all)}>{d}</Chip>)}
            </div></Card>); })}
        <h3 className="font-semibold">أنواع العقار</h3>
        <div className="flex flex-wrap gap-2">{TYPES.map((t) => <Chip key={t.id} active={types.includes(t.id)} onClick={() => setTypes(tog(types, t.id))}>{t.label}</Chip>)}</div>
        <h3 className="font-semibold">الغرض</h3>
        <div className="flex gap-2"><Chip active={purposes.includes("rent")} onClick={() => setPurposes(tog(purposes, "rent"))}>إيجار</Chip><Chip active={purposes.includes("buy")} onClick={() => setPurposes(tog(purposes, "buy"))}>بيع</Chip></div>
        {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      </Body>
      <Footer><Btn loading={loading} onClick={() => void submit()}>{editing ? "حفظ النطاق" : "إرسال للمراجعة"}</Btn></Footer>
    </MobileFrame>
  );
}

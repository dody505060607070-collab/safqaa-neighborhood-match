import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, Chip, Footer, MobileFrame, Steps, TopBar } from "@/components/safqa/ui";
import { PlaceMap } from "@/components/safqa/saudi-map";
import { useT } from "@/lib/prefs";
import { useRegions } from "@/lib/regions";
import { seo } from "@/lib/seo";
import { saveOfficeProfile, setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/setup/coverage")({ head: () => seo("نطاق الخدمة", "المنطقة والمدن التي يخدمها مكتبك."), component: () => <RequireAuth role="office"><Coverage /></RequireAuth> });
function Coverage() {
  const t = useT();
  const REGIONS = useRegions();
  const { office, cloudUser } = useApp();
  const nav = useNavigate();
  const [region, setRegion] = useState(office.region || Object.entries(REGIONS).find(([, cs]) => office.city in cs)?.[0] || "");
  const [cityQuery, setCityQuery] = useState('');
  // Offices cover whole cities only; every property type and purpose in those cities reaches them.
  const [cities, setCities] = useState<string[]>(office.coverage.map((c) => c.city).filter(Boolean).length ? office.coverage.map((c) => c.city) : office.city ? [office.city] : []);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const editing = office.status !== "none";
  const list = useMemo(() => region ? Object.keys(REGIONS[region] ?? {}) : [], [REGIONS, region]);
  const toggle = (c: string) => setCities(cities.includes(c) ? cities.filter((x) => x !== c) : [...cities, c]);
  const submit = async () => {
    if (loading) return;
    if (!cities.length) return setErr("اختر مدينة واحدة على الأقل");
    setLoading(true); setErr('');
    const next = { ...office, region: office.region || region, coverage: cities.map((city) => ({ city, districts: "all" as const })), types: [], purposes: [], status: office.status === 'none' || office.status === 'needs_info' ? 'pending' as const : office.status };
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
        <Card className="border-gold/40 bg-gold-soft/40 text-sm leading-relaxed">{t("تصلك كل الطلبات العقارية الجديدة في المدن التي تختارها، داخل التطبيق وعلى واتساب، وتتواصل مع صاحب الطلب مباشرة.")}</Card>
        <h3 className="font-semibold">{t("المنطقة")}</h3>
        <div className="flex flex-wrap gap-2">{Object.keys(REGIONS).map((r) => <Chip key={r} active={region === r} onClick={() => { setRegion(r); setCityQuery(''); }}>{r}</Chip>)}</div>
        {region && <>
          <h3 className="font-semibold">{t("المدن التي تخدمها")}</h3>
          <input value={cityQuery} onChange={e => setCityQuery(e.target.value)} placeholder={t("ابحث عن مدينة أو قرية")} aria-label={t("بحث المدن")} className="h-12 w-full rounded-xl border bg-card px-4" />
          <div className="flex max-h-64 flex-wrap gap-2 overflow-y-auto">{list.filter((c) => c.includes(cityQuery) || t(c).toLocaleLowerCase().includes(cityQuery.toLocaleLowerCase())).map((c) => <Chip key={c} active={cities.includes(c)} onClick={() => toggle(c)}>{c}</Chip>)}</div>
        </>}
        {cities.length > 0 && <div className="space-y-2"><p className="text-sm text-muted-foreground">{t("المدن المختارة")} ({cities.length})</p><div className="flex flex-wrap gap-2">{cities.map((c) => <Chip key={c} active onClick={() => toggle(c)}>{c} ✕</Chip>)}</div></div>}
        <PlaceMap region={region || undefined} city={cities[cities.length - 1]} />
        {err && <p role="alert" className="text-sm text-destructive">{t(err)}</p>}
      </Body>
      <Footer><Btn loading={loading} onClick={() => void submit()}>{editing ? "حفظ النطاق" : "إرسال للمراجعة"}</Btn></Footer>
    </MobileFrame>
  );
}

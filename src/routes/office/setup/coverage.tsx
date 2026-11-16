import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, Chip, Footer, MobileFrame, Steps, TopBar } from "@/components/safqa/ui";
import { PlaceMap } from "@/components/safqa/saudi-map";
import { useT } from "@/lib/prefs";
import { SERVICE_CITIES } from "@/lib/service-area";
import { seo } from "@/lib/seo";
import { saveOfficeProfile, setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/setup/coverage")({ head: () => seo("نطاق الخدمة", "المنطقة والمدن التي يخدمها مكتبك."), component: () => <RequireAuth role="office"><Coverage /></RequireAuth> });
function Coverage() {
  const t = useT();
  const { office, cloudUser } = useApp();
  const nav = useNavigate();
  // Offices cover whole cities only; every property type and purpose in those cities reaches them.
  const [cities, setCities] = useState<string[]>(office.coverage.map((c) => c.city).filter((c) => (SERVICE_CITIES as readonly string[]).includes(c)).length ? office.coverage.map((c) => c.city).filter((c) => (SERVICE_CITIES as readonly string[]).includes(c)) : office.city ? [office.city] : []);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const editing = office.status !== "none";
  const toggle = (c: string) => setCities(cities.includes(c) ? cities.filter((x) => x !== c) : [...cities, c]);
  const submit = async () => {
    if (loading) return;
    if (!cities.length) return setErr("اختر مدينة واحدة على الأقل");
    setLoading(true); setErr('');
    const next = { ...office, region: office.region || cities[0] || '', coverage: cities.map((city) => ({ city, districts: "all" as const })), types: [], purposes: [], status: office.status === 'none' || office.status === 'needs_info' ? 'pending' as const : office.status };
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
        <h3 className="font-semibold">{t("المدن التي تخدمها")}</h3>
        <div className="flex flex-wrap gap-2">{SERVICE_CITIES.map((c) => <Chip key={c} active={cities.includes(c)} onClick={() => toggle(c)}>{c}</Chip>)}</div>
        {cities.length > 0 && <div className="space-y-2"><p className="text-sm text-muted-foreground">{t("المدن المختارة")} ({cities.length})</p><div className="flex flex-wrap gap-2">{cities.map((c) => <Chip key={c} active onClick={() => toggle(c)}>{c} ✕</Chip>)}</div></div>}
        <PlaceMap city={cities[cities.length - 1]} />
        {err && <p role="alert" className="text-sm text-destructive">{t(err)}</p>}
      </Body>
      <Footer><Btn loading={loading} onClick={() => void submit()}>{editing ? "حفظ النطاق" : "إرسال للمراجعة"}</Btn></Footer>
    </MobileFrame>
  );
}

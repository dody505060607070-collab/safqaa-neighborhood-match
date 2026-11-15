import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { LocationPicker } from "@/components/safqa/saudi-map";
import { Body, Btn, Chip, Field, Footer, MobileFrame, Steps, TopBar } from "@/components/safqa/ui";
import { toE164 } from "@/lib/phone";
import { useT } from "@/lib/prefs";
import { useRegions } from "@/lib/regions";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/setup/profile")({ head: () => seo("بيانات المكتب", "بيانات المكتب وموقعه ومدينته."), component: () => <RequireAuth role="office"><Profile /></RequireAuth> });

/** Region that contains a city (used for offices saved before the region was stored). */
const regionOf = (regions: Record<string, Record<string, string[]>>, city: string) => Object.entries(regions).find(([, cs]) => city in cs)?.[0] ?? "";

function Profile() {
  const t = useT();
  const REGIONS = useRegions();
  const { office } = useApp();
  const nav = useNavigate();
  const [f, setF] = useState({ name: office.name, fal: office.fal, phone: office.phone, manager: office.manager ?? "", about: office.about ?? "", address: office.address ?? "" });
  const [region, setRegion] = useState(office.region || regionOf(REGIONS, office.city));
  const [city, setCity] = useState(office.region || office.status !== "none" ? office.city : "");
  const [cityQuery, setCityQuery] = useState("");
  const [lat, setLat] = useState(office.latitude?.toString() ?? "");
  const [lng, setLng] = useState(office.longitude?.toString() ?? "");
  const [e, setE] = useState<Record<string, string>>({});
  const cities = region ? Object.keys(REGIONS[region] ?? {}) : [];
  const save = () => {
    const err: Record<string, string> = {};
    if (f.name.trim().length < 3) err["name"] = "أدخل اسم المكتب";
    if (!/^\d{10}$/.test(f.fal)) err["fal"] = "رقم رخصة فال 10 أرقام";
    if (!region) err["region"] = "اختر المنطقة";
    if (!city) err["city"] = "اختر المدينة";
    if (f.manager.trim().length < 3) err["manager"] = "أدخل اسم المسؤول";
    const phone = toE164(f.phone);
    if (!phone) err["phone"] = "أدخل رقم واتساب صحيح لاستقبال الطلبات";
    const la = Number(lat), ln = Number(lng);
    if (!lat.trim() || !lng.trim() || !Number.isFinite(la) || !Number.isFinite(ln) || la < -90 || la > 90 || ln < -180 || ln > 180) err["latitude"] = "حدد موقع المكتب: «موقعي الحالي» أو الصق رابط خرائط Google أو أدخل خط العرض والطول";
    setE(err); if (Object.keys(err).length) return;
    setState((s) => {
      // The main city is always part of the service area.
      const coverage = s.office.coverage.some((c) => c.city === city) ? s.office.coverage : [{ city, districts: "all" as const }, ...s.office.coverage.filter((c) => c.city !== s.office.city)];
      return { office: { ...s.office, name: f.name.trim(), fal: f.fal, region, city, coverage, phone: phone ?? "", manager: f.manager.trim(), about: f.about.trim(), address: f.address.trim(), latitude: la, longitude: ln } };
    });
    nav({ to: "/office/setup/documents" });
  };
  const b = (k: keyof typeof f) => ({ value: f[k], onChange: (ev: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: ev.target.value }), error: e[k] });
  return (
    <MobileFrame>
      <TopBar title="بيانات المكتب" backTo="/partner" /><Steps step={1} total={3} />
      <Body className="pt-4">
        <Field label="اسم المكتب" {...b("name")} placeholder="مكتب الديار العقاري" />
        <Field label="رقم رخصة فال" inputMode="numeric" maxLength={10} dir="ltr" {...b("fal")} hint="رخصة الوساطة العقارية من الهيئة العامة للعقار" />
        <Field label="اسم المسؤول" {...b("manager")} />
        <Field label="رقم واتساب لاستقبال الطلبات" inputMode="tel" dir="ltr" {...b("phone")} hint="تصلك عليه الطلبات الجديدة في مدينتك" />

        <h3 className="pt-2 font-semibold">{t("المنطقة")}</h3>
        <div className="flex flex-wrap gap-2">{Object.keys(REGIONS).map((r) => <Chip key={r} active={region === r} onClick={() => { setRegion(r); setCity(""); setCityQuery(""); }}>{r}</Chip>)}</div>
        {e["region"] && <p role="alert" className="text-sm text-destructive">{t(e["region"])}</p>}
        {region && <>
          <h3 className="font-semibold">{t("المدينة")}</h3>
          <input value={cityQuery} onChange={(ev) => setCityQuery(ev.target.value)} placeholder={t("ابحث عن مدينة أو قرية")} aria-label={t("بحث المدن")} className="h-12 w-full rounded-xl border bg-card px-4" />
          <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">{cities.filter((c) => c.includes(cityQuery) || t(c).toLocaleLowerCase().includes(cityQuery.toLocaleLowerCase())).map((c) => <Chip key={c} active={city === c} onClick={() => setCity(c)}>{c}</Chip>)}</div>
          {e["city"] && <p role="alert" className="text-sm text-destructive">{t(e["city"])}</p>}
        </>}

        <h3 className="pt-2 font-semibold">{t("موقع المكتب على الخريطة")}</h3>
        <LocationPicker lat={lat && Number.isFinite(Number(lat)) ? Number(lat) : null} lng={lng && Number.isFinite(Number(lng)) ? Number(lng) : null} focus={city ? `${city}، ${region}، المملكة العربية السعودية` : region ? `منطقة ${region}، المملكة العربية السعودية` : ""} onChange={(a, o) => { setLat(String(a)); setLng(String(o)); }} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="خط العرض" inputMode="decimal" dir="ltr" value={lat} onChange={(ev) => setLat(ev.target.value)} error={e["latitude"]} placeholder="26.3" />
          <Field label="خط الطول" inputMode="decimal" dir="ltr" value={lng} onChange={(ev) => setLng(ev.target.value)} placeholder="43.9" />
        </div>
        <Field label="عنوان المكتب (اختياري)" {...b("address")} />
        <Field label="نبذة عن المكتب (اختياري)" {...b("about")} />
      </Body>
      <Footer><Btn onClick={save}>حفظ ومتابعة</Btn></Footer>
    </MobileFrame>
  );
}

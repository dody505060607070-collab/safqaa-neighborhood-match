import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, FileUp, ImageUp } from "lucide-react";
import { useRef, useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { LocationPicker } from "@/components/safqa/saudi-map";
import { Body, Btn, Card, Chip, Field, Footer, MobileFrame, TopBar } from "@/components/safqa/ui";
import { toE164 } from "@/lib/phone";
import { useT } from "@/lib/prefs";
import { useRegions } from "@/lib/regions";
import { seo } from "@/lib/seo";
import { saveOfficeProfile, setState, uploadPrivateAttachment, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/setup/profile")({ head: () => seo("التعاقد مع صفقة", "بيانات المكتب ورخصة فال والموقع لإرسال طلب التعاقد."), component: () => <RequireAuth role="office"><Profile /></RequireAuth> });

/** Region that contains a city (used for offices saved before the region was stored). */
const regionOf = (regions: Record<string, Record<string, string[]>>, city: string) => Object.entries(regions).find(([, cs]) => city in cs)?.[0] ?? "";

/** Private upload (only Safqa staff can open it). */
function Upload({ k, label, hint, image }: { k: "fal" | "photo"; label: string; hint: string; image?: boolean }) {
  const { office, cloudUser } = useApp();
  const t = useT();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const done = office.docs[k]?.includes("/");
  const pick = async (f: File) => {
    if (!cloudUser) return setErr("سجّل الدخول بحساب حقيقي لرفع المستندات");
    setErr(""); setBusy(true);
    try { const path = await uploadPrivateAttachment(f); setState((s) => ({ office: { ...s.office, docs: { ...s.office.docs, [k]: path } } })); }
    catch (e) { setErr(e instanceof Error ? e.message : "تعذّر رفع الملف"); }
    finally { setBusy(false); }
  };
  const Icon = done ? CheckCircle2 : image ? ImageUp : FileUp;
  return (
    <Card className="flex items-center gap-3">
      <span className="grid size-12 shrink-0 place-items-center rounded-full border border-gold/40"><Icon className={`size-5 ${done ? "text-success" : "text-gold"}`} /></span>
      <div className="min-w-0 flex-1"><p className="font-semibold">{t(label)}</p><p className="text-xs text-muted-foreground">{t(done ? "تم الرفع" : hint)}</p>{err && <p role="alert" className="mt-1 text-xs text-destructive">{t(err)}</p>}</div>
      <Btn variant="outline" className="h-11 w-auto px-5" loading={busy} onClick={() => ref.current?.click()}>{done ? "استبدال" : "رفع"}</Btn>
      <input ref={ref} type="file" accept={image ? "image/*" : "application/pdf,image/*"} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void pick(f); e.target.value = ""; }} />
    </Card>
  );
}

function Profile() {
  const t = useT();
  const REGIONS = useRegions();
  const app = useApp();
  const { office } = app;
  const nav = useNavigate();
  const applying = office.status === "none" || office.status === "needs_info";
  const [f, setF] = useState({ manager: office.manager || (app.cloudUser ? app.name : ""), name: office.name, fal: office.fal, phone: office.phone || app.phone || "" });
  const [region, setRegion] = useState(office.region || regionOf(REGIONS, office.city));
  const [city, setCity] = useState(office.region || office.status !== "none" ? office.city : "");
  const [cityQuery, setCityQuery] = useState("");
  const [lat, setLat] = useState(office.latitude?.toString() ?? "");
  const [lng, setLng] = useState(office.longitude?.toString() ?? "");
  const [e, setE] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const cities = region ? Object.keys(REGIONS[region] ?? {}) : [];
  const submit = async () => {
    if (loading) return;
    const err: Record<string, string> = {};
    if (f.manager.trim().length < 3) err["manager"] = "أدخل اسمك";
    if (f.name.trim().length < 3) err["name"] = "أدخل اسم المكتب";
    if (!/^\d{10}$/.test(f.fal)) err["fal"] = "رقم رخصة فال 10 أرقام";
    const phone = toE164(f.phone);
    if (!phone) err["phone"] = "أدخل رقم واتساب صحيح لاستقبال الطلبات";
    if (!region) err["region"] = "اختر المنطقة";
    if (!city) err["city"] = "اختر المدينة";
    const la = Number(lat), ln = Number(lng);
    if (!lat.trim() || !lng.trim() || !Number.isFinite(la) || !Number.isFinite(ln) || la < -90 || la > 90 || ln < -180 || ln > 180) err["latitude"] = "حدد موقع المكتب: «موقعي الحالي» أو الصق رابط خرائط Google أو أدخل خط العرض والطول";
    if (app.cloudUser && !office.docs["fal"]?.includes("/")) err["docs"] = "ارفع صورة رخصة فال";
    if (app.cloudUser && !office.docs["photo"]?.includes("/")) err["docs"] = err["docs"] ?? "ارفع صورتك أو شعار المكتب";
    setE(err); if (Object.keys(err).length) return;
    // The main city is always part of the service area; Safqa can widen it after review.
    const coverage = office.coverage.some((c) => c.city === city) ? office.coverage : [{ city, districts: "all" as const }, ...office.coverage.filter((c) => c.city !== office.city)];
    const { id: _oldId, ...docs } = office.docs;
    const next = { ...office, docs, name: f.name.trim(), fal: f.fal, region, city, coverage, phone: phone ?? "", manager: f.manager.trim(), latitude: la, longitude: ln, types: [], purposes: [], status: applying ? "pending" as const : office.status };
    setLoading(true);
    try {
      if (app.cloudUser) await saveOfficeProfile(next); else setState(() => ({ office: next }));
      await nav({ to: applying ? "/office/verification" : "/account" });
    } catch (x) { setE({ submit: x instanceof Error ? x.message : "تعذّر إرسال الطلب" }); }
    finally { setLoading(false); }
  };
  const b = (k: keyof typeof f) => ({ value: f[k], onChange: (ev: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: ev.target.value }), error: e[k] });
  return (
    <MobileFrame>
      <TopBar title={applying ? "التعاقد مع صفقة" : "بيانات المكتب"} backTo={applying ? "/partner" : "/account"} />
      <Body className="pt-4">
        {applying && <p className="text-sm leading-relaxed text-muted-foreground">{t("املأ بياناتك وارفع رخصة فال، وسيراجعها فريق صفقة ويتواصل معك على رقمك.")}</p>}
        <Field label="اسمك" {...b("manager")} autoComplete="name" />
        <Field label="اسم المكتب" {...b("name")} placeholder="مكتب الديار العقاري" />
        <Field label="رقم رخصة فال" inputMode="numeric" maxLength={10} dir="ltr" {...b("fal")} hint="رخصة الوساطة العقارية من الهيئة العامة للعقار" />
        <Field label="رقم واتساب لاستقبال الطلبات" inputMode="tel" dir="ltr" {...b("phone")} hint="تصلك عليه الطلبات الجديدة في منطقتك" />
        <Upload k="fal" label="صورة رخصة فال" hint="PDF أو صورة، حتى 10 ميجابايت" />
        <Upload k="photo" label="صورتك أو شعار المكتب" hint="صورة واضحة، حتى 10 ميجابايت" image />
        {e["docs"] && <p role="alert" className="text-sm text-destructive">{t(e["docs"])}</p>}
        <p className="text-xs text-muted-foreground">{t("تطّلع إدارة صفقة وحدها على هذه الملفات.")}</p>

        <h3 className="pt-2 font-semibold">{t("المنطقة")}</h3>
        <div className="flex flex-wrap gap-2">{Object.keys(REGIONS).map((r) => <Chip key={r} active={region === r} onClick={() => { setRegion(r); setCity(""); setCityQuery(""); }}>{r}</Chip>)}</div>
        {e["region"] && <p role="alert" className="text-sm text-destructive">{t(e["region"])}</p>}
        {region && <>
          <h3 className="font-semibold">{t("المدينة")}</h3>
          <input value={cityQuery} onChange={(ev) => setCityQuery(ev.target.value)} placeholder={t("ابحث عن مدينة أو قرية")} aria-label={t("بحث المدن")} className="h-12 w-full rounded-full border bg-card px-5" />
          <div className="flex max-h-48 flex-wrap gap-2 overflow-y-auto">{cities.filter((c) => c.includes(cityQuery) || t(c).toLocaleLowerCase().includes(cityQuery.toLocaleLowerCase())).map((c) => <Chip key={c} active={city === c} onClick={() => setCity(c)}>{c}</Chip>)}</div>
          {e["city"] && <p role="alert" className="text-sm text-destructive">{t(e["city"])}</p>}
        </>}

        <h3 className="pt-2 font-semibold">{t("موقع المكتب على الخريطة")}</h3>
        <LocationPicker lat={lat && Number.isFinite(Number(lat)) ? Number(lat) : null} lng={lng && Number.isFinite(Number(lng)) ? Number(lng) : null} focus={city ? `${city}، ${region}، المملكة العربية السعودية` : region ? `منطقة ${region}، المملكة العربية السعودية` : ""} onChange={(a, o) => { setLat(String(a)); setLng(String(o)); }} />
        <div className="grid grid-cols-2 gap-3">
          <Field label="خط العرض" inputMode="decimal" dir="ltr" value={lat} onChange={(ev) => setLat(ev.target.value)} error={e["latitude"]} placeholder="26.3" />
          <Field label="خط الطول" inputMode="decimal" dir="ltr" value={lng} onChange={(ev) => setLng(ev.target.value)} placeholder="43.9" />
        </div>
        {e["submit"] && <p role="alert" className="text-sm text-destructive">{t(e["submit"])}</p>}
      </Body>
      <Footer><Btn loading={loading} onClick={() => void submit()}>{applying ? "رفع الطلب" : "حفظ"}</Btn></Footer>
    </MobileFrame>
  );
}

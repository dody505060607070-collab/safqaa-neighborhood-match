import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, FileUp, ImageUp } from "lucide-react";
import { useRef, useState } from "react";
import { RequireAuth } from "@/components/safqa/guards";
import { Body, Btn, Card, Field, Footer, MobileFrame, TopBar } from "@/components/safqa/ui";
import { toE164 } from "@/lib/phone";
import { useT } from "@/lib/prefs";
import { SERVICE_CITIES, isServiceCity } from "@/lib/service-area";
import { seo } from "@/lib/seo";
import { saveOfficeProfile, setState, uploadPrivateAttachment, useApp } from "@/lib/store";

export const Route = createFileRoute("/office/setup/profile")({ head: () => seo("التعاقد مع صفقة", "بيانات المكتب والسجل التجاري أو رخصة فال والشعار لإرسال طلب التعاقد."), component: () => <RequireAuth role="office"><Profile /></RequireAuth> });

/** Private upload (only Safqa staff can open it). */
function Upload({ k, label, hint, image }: { k: "fal" | "cr" | "logo" | "photo"; label: string; hint: string; image?: boolean }) {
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

type LicenseKind = "cr" | "fal";
const LICENSE: Record<LicenseKind, { name: string; hint: string; doc: string }> = {
  cr: { name: "رقم السجل التجاري", hint: "السجل التجاري الساري للمكتب، 10 أرقام", doc: "صورة السجل التجاري" },
  fal: { name: "رقم رخصة فال", hint: "رخصة الوساطة العقارية السارية من الهيئة العامة للعقار، 10 أرقام", doc: "صورة رخصة فال" },
};

function Profile() {
  const t = useT();
  const app = useApp();
  const { office } = app;
  const nav = useNavigate();
  const applying = office.status === "none" || office.status === "needs_info";
  const [kind, setKind] = useState<LicenseKind>(office.cr && !office.fal ? "cr" : "fal");
  const [f, setF] = useState({ manager: office.manager || (app.cloudUser ? app.name : ""), name: office.name, license: (office.cr && !office.fal ? office.cr : office.fal) || "", phone: office.phone || app.phone || "" });
  const [city, setCity] = useState(isServiceCity(office.city) ? office.city : "");
  const [e, setE] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const has = (k: string) => !!office.docs[k]?.includes("/");
  const submit = async () => {
    if (loading) return;
    const err: Record<string, string> = {};
    if (f.manager.trim().length < 3) err["manager"] = "أدخل اسمك";
    if (f.name.trim().length < 3) err["name"] = "أدخل اسم المكتب";
    if (!/^\d{10}$/.test(f.license)) err["license"] = kind === "cr" ? "رقم السجل التجاري 10 أرقام" : "رقم رخصة فال 10 أرقام";
    const phone = toE164(f.phone);
    if (!phone) err["phone"] = "أدخل رقم واتساب صحيح لاستقبال الطلبات";
    if (!city) err["city"] = "اختر المدينة: الرياض أو القصيم";
    // A real, current licence document is required; numbers alone are not accepted.
    if (app.cloudUser && !has(kind)) err["docs"] = `ارفع ${LICENSE[kind].doc}`;
    else if (app.cloudUser && !has("logo") && !has("photo")) err["docs"] = "ارفع شعار المكتب";
    else if (app.cloudUser && !has("photo") && !has("logo")) err["docs"] = "ارفع صورة المكتب";
    setE(err); if (Object.keys(err).length) return;
    // The main city is always part of the service area; Safqa can widen it after review.
    const coverage = office.coverage.some((c) => c.city === city) ? office.coverage : [{ city, districts: "all" as const }, ...office.coverage.filter((c) => c.city !== office.city)];
    const { id: _oldId, ...docs } = office.docs;
    const next = { ...office, docs, name: f.name.trim(), cr: kind === "cr" ? f.license : "", fal: kind === "fal" ? f.license : "", region: city, city, coverage, phone: phone ?? "", manager: f.manager.trim(), types: [], purposes: [], status: applying ? "pending" as const : office.status };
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
        {applying && <p className="text-sm leading-relaxed text-muted-foreground">{t("عبّ بيانات مكتبك وارفع السجل التجاري أو رخصة فال السارية، وفريق صفقة يراجعها ويتواصل معك.")}</p>}
        <Field label="اسمك" {...b("manager")} autoComplete="name" />
        <Field label="اسم المكتب" {...b("name")} placeholder="مكتب الديار العقاري" />

        <h3 className="pt-2 font-semibold">{t("ترخيص المكتب")}</h3>
        <div role="radiogroup" aria-label={t("ترخيص المكتب")} className="grid grid-cols-2 gap-2">
          {(["cr", "fal"] as const).map((k) => <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={`press min-h-12 rounded-[22px] border bg-card text-sm font-semibold ${kind === k ? "premium-tile-active border-gold" : "hover:border-gold/50"}`}>{t(k === "cr" ? "سجل تجاري" : "رخصة فال")}</button>)}
        </div>
        <Field label={LICENSE[kind].name} inputMode="numeric" maxLength={10} dir="ltr" {...b("license")} hint={LICENSE[kind].hint} />
        <Upload k={kind} label={LICENSE[kind].doc} hint="الوثيقة الفعلية السارية (PDF أو صورة)، حتى 10 ميجابايت" />
        <Field label="رقم واتساب لاستقبال الطلبات" inputMode="tel" dir="ltr" {...b("phone")} hint="تجيك عليه الطلبات الجديدة في منطقتك" />
        <Upload k="logo" label="شعار المكتب" hint="صورة واضحة للشعار، حتى 10 ميجابايت" image />
        <Upload k="photo" label="صورة المكتب" hint="صورة للمكتب من الداخل أو الواجهة، حتى 10 ميجابايت" image />
        {e["docs"] && <p role="alert" className="text-sm text-destructive">{t(e["docs"])}</p>}
        <p className="text-xs text-muted-foreground">{t("تطّلع إدارة صفقة وحدها على هذه الملفات.")}</p>

        <h3 className="pt-2 font-semibold">{t("المدينة")}</h3>
        <div role="radiogroup" aria-label={t("المدينة")} className="grid grid-cols-2 gap-2">{SERVICE_CITIES.map((c) => <button key={c} type="button" role="radio" aria-checked={city === c} onClick={() => setCity(c)} className={`press min-h-12 rounded-[22px] border bg-card text-sm font-semibold ${city === c ? "premium-tile-active border-gold" : "hover:border-gold/50"}`}>{t(c)}</button>)}</div>
        {e["city"] && <p role="alert" className="text-sm text-destructive">{t(e["city"])}</p>}
        {e["submit"] && <p role="alert" className="text-sm text-destructive">{t(e["submit"])}</p>}
      </Body>
      <Footer><Btn loading={loading} onClick={() => void submit()}>{applying ? "أرسل الطلب" : "حفظ"}</Btn></Footer>
    </MobileFrame>
  );
}

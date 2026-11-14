import { useNavigate } from "@tanstack/react-router";
import { ImagePlus } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Body, Btn, Chip, Field, Footer, TextArea, Toggle } from "./ui";
import { useCatalog, type Property } from "@/lib/data";
import { useRegions } from "@/lib/regions";
import { setState } from "@/lib/store";

/** Shared add/edit property form. */
export function PropertyForm({ initial, returnTo }: { initial?: Property; returnTo: string }) {
  const { features: FEATURES, types: TYPES } = useCatalog();
  const REGIONS = useRegions();
  const CITIES = useMemo(() => [...new Set(Object.values(REGIONS).flatMap(c => Object.keys(c)))], [REGIONS]);
  const nav = useNavigate();
  const [p, setP] = useState<Property>(initial ?? { id: `p-${Date.now()}`, title: "", type: "apartment", purpose: "rent", city: "بريدة", district: "", price: 0, period: "yearly", area: 0, rooms: 3, baths: 2, features: [], description: "", available: true, adLicense: "" });
  const [photos, setPhotos] = useState<string[]>([]);
  const [e, setE] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const up = (x: Partial<Property>) => setP({ ...p, ...x });
  const n = (v: string) => Number(v.replace(/\D/g, "")) || 0;
  const save = () => {
    const err: Record<string, string> = {};
    if (p.title.trim().length < 3) err["title"] = "أدخل عنوانًا للعقار";
    if (!p.district.trim()) err["district"] = "أدخل الحي";
    if (!p.price) err["price"] = "أدخل السعر";
    if (!p.area) err["area"] = "أدخل المساحة";
    if (p.available && !p.adLicense.trim()) err["adLicense"] = "رقم ترخيص الإعلان مطلوب للعقار المتاح";
    setE(err); if (Object.keys(err).length) return;
    setLoading(true);
    setTimeout(() => { setState((s) => ({ properties: initial ? s.properties.map((x) => (x.id === p.id ? p : x)) : [p, ...s.properties] })); toast.success(initial ? "تم حفظ التعديلات" : "تمت إضافة العقار"); nav({ to: returnTo }); }, 400);
  };
  return (
    <>
      <Body>
        <label className="flex h-28 cursor-pointer flex-col items-center justify-center gap-1 rounded-[18px] border border-dashed bg-card text-sm text-muted-foreground">
          <ImagePlus className="size-7 text-gold" />{photos.length ? `${photos.length} صور مختارة` : "أضف صور العقار"}
          <input type="file" accept="image/*" multiple className="hidden" onChange={(ev) => setPhotos(Array.from(ev.target.files ?? []).map((f) => f.name))} />
        </label>
        <Field label="عنوان العقار" value={p.title} error={e["title"]} onChange={(ev) => up({ title: ev.target.value })} />
        <div className="flex flex-wrap gap-2">{TYPES.map((t) => <Chip key={t.id} active={p.type === t.id} onClick={() => up({ type: t.id })}>{t.label}</Chip>)}</div>
        <div className="flex gap-2"><Chip active={p.purpose === "rent"} onClick={() => up({ purpose: "rent", period: "yearly" })}>إيجار</Chip><Chip active={p.purpose === "buy"} onClick={() => up({ purpose: "buy", period: "once" })}>بيع</Chip></div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5"><span className="text-sm font-medium">المدينة</span><select value={p.city} onChange={(ev) => up({ city: ev.target.value })} className="h-12 w-full rounded-[12px] border bg-card px-3">{CITIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <Field label="الحي" value={p.district} error={e["district"]} onChange={(ev) => up({ district: ev.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="السعر (ريال)" inputMode="numeric" value={p.price || ""} error={e["price"]} onChange={(ev) => up({ price: n(ev.target.value) })} />
          {p.purpose === "rent" ? <label className="block space-y-1.5"><span className="text-sm font-medium">الدورية</span><select value={p.period} onChange={(ev) => up({ period: ev.target.value as Property["period"] })} className="h-12 w-full rounded-[12px] border bg-card px-3"><option value="yearly">سنويًا</option><option value="monthly">شهريًا</option></select></label> : <div />}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="المساحة م²" inputMode="numeric" value={p.area || ""} error={e["area"]} onChange={(ev) => up({ area: n(ev.target.value) })} />
          <Field label="الغرف" inputMode="numeric" value={p.rooms} onChange={(ev) => up({ rooms: n(ev.target.value) })} />
          <Field label="دورات المياه" inputMode="numeric" value={p.baths} onChange={(ev) => up({ baths: n(ev.target.value) })} />
        </div>
        <h3 className="font-semibold">المرافق</h3>
        <div className="flex flex-wrap gap-2">{FEATURES.map((f) => <Chip key={f} active={p.features.includes(f)} onClick={() => up({ features: p.features.includes(f) ? p.features.filter((x) => x !== f) : [...p.features, f] })}>{f}</Chip>)}</div>
        <TextArea label="الوصف" value={p.description} onChange={(ev) => up({ description: ev.target.value })} />
        <Field label="رقم ترخيص الإعلان" dir="ltr" value={p.adLicense} error={e["adLicense"]} onChange={(ev) => up({ adLicense: ev.target.value })} hint="مطلوب عند عرض العقار المتاح وفق أنظمة الهيئة العامة للعقار" />
        <Toggle checked={p.available} onChange={(v) => up({ available: v })} label="متاح" desc="العقارات غير المتاحة لا تُختار في العروض" />
      </Body>
      <Footer><Btn loading={loading} onClick={save}>{initial ? "حفظ التعديلات" : "إضافة العقار"}</Btn></Footer>
    </>
  );
}

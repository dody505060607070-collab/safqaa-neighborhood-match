import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";
import { Chip, Sheet, Btn } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { REGIONS } from "@/lib/data";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/location")({ head: () => seo("الموقع", "اختر المنطقة ثم المدينة ثم الأحياء."), component: Step });
function Step() {
  const { draft } = useApp();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof draft>) => setState((s) => ({ draft: { ...s.draft, ...p } }));
  const cities = draft.region ? Object.keys(REGIONS[draft.region] ?? {}) : [];
  const districts = draft.region && draft.city ? REGIONS[draft.region]?.[draft.city] ?? [] : [];
  const toggle = (d: string) => up({ districts: draft.districts.includes(d) ? draft.districts.filter((x) => x !== d) : [...draft.districts, d], allDistricts: false });
  return (
    <WizardShell step={2} title="أين تبحث؟" sub="حدد المنطقة والمدينة والأحياء المفضلة" back="/requests/new/type" next="/requests/new/specs"
      onNext={() => { if (!draft.city || (!draft.allDistricts && draft.districts.length === 0)) { setErr("اختر المدينة وحيًا واحدًا على الأقل أو كل الأحياء"); return false; } return true; }}>
      <h3 className="font-semibold">المنطقة</h3>
      <div className="flex flex-wrap gap-2">{Object.keys(REGIONS).map((r) => <Chip key={r} active={draft.region === r} onClick={() => up({ region: r, city: undefined, districts: [] } as never)}>{r}</Chip>)}</div>
      {cities.length > 0 && <><h3 className="font-semibold">المدينة</h3>
        <div className="flex flex-wrap gap-2">{cities.map((c) => <Chip key={c} active={draft.city === c} onClick={() => up({ city: c, districts: [] })}>{c}</Chip>)}</div></>}
      {draft.city && <>
        <h3 className="font-semibold">الأحياء</h3>
        <button onClick={() => setOpen(true)} className="flex h-12 w-full items-center gap-2 rounded-[12px] border bg-card px-4 text-muted-foreground"><Search className="size-5" />ابحث واختر الأحياء</button>
        <div className="flex flex-wrap gap-2">
          <Chip active={!!draft.allDistricts} onClick={() => up({ allDistricts: !draft.allDistricts, districts: [] })}>كل أحياء {draft.city}</Chip>
          {draft.districts.map((d) => <Chip key={d} active onClick={() => toggle(d)}>حي {d}</Chip>)}
        </div>
      </>}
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

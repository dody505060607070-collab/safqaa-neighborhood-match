import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Choice } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { DrawnIcon, typeArt } from "@/components/safqa/drawn-icons";
import { useCatalog } from "@/lib/data";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/type")({ head: () => seo("الغرض ونوع العقار", "حدد إيجار أو شراء ونوع العقار."), component: Step });
function Step() {
  const { types: TYPES } = useCatalog();
  const { draft } = useApp();
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof draft>) => setState((s) => ({ draft: { ...s.draft, ...p } }));
  return (
    <WizardShell step={1} title="طلب عقار جديد" sub="أخبرنا بتفاصيل طلبك لنوصلك بالعرض المناسب" back="/home" next="/requests/new/location"
      onNext={() => { if (!draft.purpose || !TYPES.some(t => t.id === draft.type)) { setErr("اختر الغرض ونوع العقار للمتابعة"); return false; } return true; }}>
      <h3 className="font-semibold">الغرض من الطلب</h3>
      <div role="radiogroup" aria-label="الغرض" className="grid grid-cols-2 gap-3">
        <Choice active={draft.purpose === "rent"} onClick={() => up({ purpose: "rent", period: undefined } as never)} art={<DrawnIcon art="rent" active={draft.purpose === "rent"} />} title="إيجار" />
        <Choice active={draft.purpose === "buy"} onClick={() => up({ purpose: "buy" })} art={<DrawnIcon art="buy" active={draft.purpose === "buy"} />} title="شراء" />
      </div>
      <h3 className="pt-2 font-semibold">نوع العقار</h3>
      <div className="grid grid-cols-3 gap-3">
        {TYPES.map((t) => { const a = draft.type === t.id; return (
          <button key={t.id} aria-pressed={a} onClick={() => up({ type: t.id })} className={`press flex h-28 flex-col items-center justify-center gap-2 rounded-[26px] border bg-card transition-colors ${a ? "border-gold bg-gold-soft ring-1 ring-gold" : "hover:border-gold/50"}`}>
            <DrawnIcon art={typeArt(t.id)} active={a} /><span className="text-sm font-medium">{t.label}</span></button>); })}
      </div>
      <h3 className="pt-2 font-semibold">الفئة</h3>
      <div role="radiogroup" aria-label="الفئة" className="grid grid-cols-2 gap-3">
        <Choice active={(draft.category ?? "سكني") === "سكني"} onClick={() => up({ category: "سكني" })} art={<DrawnIcon art="residential" active={(draft.category ?? "سكني") === "سكني"} />} title="سكني" />
        <Choice active={draft.category === "تجاري"} onClick={() => up({ category: "تجاري" })} art={<DrawnIcon art="commercial" active={draft.category === "تجاري"} />} title="تجاري" />
      </div>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
    </WizardShell>
  );
}

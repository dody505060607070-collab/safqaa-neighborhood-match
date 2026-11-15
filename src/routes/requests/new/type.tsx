import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { WizardShell } from "@/components/safqa/wizard";
import { ChoiceTile, TileGrid, typeArt } from "@/components/safqa/drawn-icons";
import { useCatalog } from "@/lib/data";
import { conditionApplies, conditionReady } from "@/lib/condition";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/type")({ head: () => seo("الغرض ونوع العقار", "حدد إيجار أو شراء ونوع العقار."), component: Step });
function Step() {
  const { types: TYPES } = useCatalog();
  const { draft } = useApp();
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof draft>) => setState((s) => ({ draft: { ...s.draft, ...p } }));
  const category = draft.category ?? "سكني";
  const askCondition = conditionApplies(draft.type);
  return (
    <WizardShell step={1} title="طلب عقار جديد" sub="أخبرنا بتفاصيل طلبك لنوصلك بالعرض المناسب" back="/home" next="/requests/new/location"
      onNext={() => {
        if (!draft.purpose || !TYPES.some(t => t.id === draft.type)) { setErr("اختر الغرض ونوع العقار للمتابعة"); return false; }
        if (!conditionReady(draft.type, draft.condition)) { setErr("اختر هل تريد العقار جديدًا أم مستعملًا"); return false; }
        return true;
      }}>
      <h3 className="font-semibold">الغرض من الطلب</h3>
      <div role="radiogroup" aria-label="الغرض"><TileGrid>
        <ChoiceTile radio active={draft.purpose === "rent"} onClick={() => up({ purpose: "rent", period: undefined } as never)} art="rent" title="إيجار" desc="استلم مفتاحك" />
        <ChoiceTile radio active={draft.purpose === "buy"} onClick={() => up({ purpose: "buy" })} art="buy" title="شراء" desc="تملّك عقارك" />
      </TileGrid></div>
      <h3 className="pt-2 font-semibold">نوع العقار</h3>
      <TileGrid cols={3}>
        {TYPES.map((t) => <ChoiceTile key={t.id} active={draft.type === t.id} art={typeArt(t.id)} title={t.label}
          onClick={() => up(conditionApplies(t.id) ? { type: t.id } : { type: t.id, condition: undefined })} />)}
      </TileGrid>
      <div className="safqa-collapse" data-open={askCondition}>
        <div>
          <h3 className="pt-2 pb-3 font-semibold">حالة العقار</h3>
          <div role="radiogroup" aria-label="حالة العقار"><TileGrid>
            <ChoiceTile radio active={draft.condition === "new"} onClick={() => up({ condition: "new" })} art="brandNew" title="جديد" desc="لم يُسكن من قبل" />
            <ChoiceTile radio active={draft.condition === "used"} onClick={() => up({ condition: "used" })} art="used" title="مستعمل" desc="سبق سكنه" />
          </TileGrid></div>
        </div>
      </div>
      <h3 className="pt-2 font-semibold">الفئة</h3>
      <div role="radiogroup" aria-label="الفئة"><TileGrid>
        <ChoiceTile radio active={category === "سكني"} onClick={() => up({ category: "سكني" })} art="residential" title="سكني" />
        <ChoiceTile radio active={category === "تجاري"} onClick={() => up({ category: "تجاري" })} art="commercial" title="تجاري" />
      </TileGrid></div>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
    </WizardShell>
  );
}

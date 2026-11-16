import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { WizardShell } from "@/components/safqa/wizard";
import { ChoiceTile, TileGrid, typeArt } from "@/components/safqa/drawn-icons";
import { typeInCategory, useCatalog } from "@/lib/data";
import { conditionApplies, conditionReady } from "@/lib/condition";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/type")({ head: () => seo("الغرض ونوع العقار", "حدد إيجار أو شراء ونوع العقار."), component: Step });
const Label = ({ children }: { children: string }) => <h3 className="mb-1.5 text-sm font-semibold text-muted-foreground">{children}</h3>;
/** Order: purpose → category → property type → condition, all on one phone screen. */
function Step() {
  const { types: ALL } = useCatalog();
  const { draft } = useApp();
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof draft>) => { setErr(""); setState((s) => ({ draft: { ...s.draft, ...p } })); };
  const category = draft.category ?? "سكني";
  const TYPES = ALL.filter((t) => typeInCategory(t.id, category));
  const askCondition = conditionApplies(draft.type);
  const pickCategory = (c: "سكني" | "تجاري") => up(draft.type && !typeInCategory(draft.type, c) ? { category: c, type: undefined, condition: undefined } as never : { category: c });
  return (
    <WizardShell step={1} title="طلب عقار جديد" back="/home" next="/requests/new/location"
      onNext={() => {
        if (!draft.purpose || !TYPES.some(t => t.id === draft.type)) { setErr("اختر الغرض ونوع العقار للمتابعة"); return false; }
        if (!conditionReady(draft.type, draft.condition)) { setErr("اختر هل تريد العقار جديدًا أم مستعملًا"); return false; }
        return true;
      }}>
      <section>
        <Label>الغرض من الطلب</Label>
        <div role="radiogroup" aria-label="الغرض"><TileGrid>
          <ChoiceTile compact radio active={draft.purpose === "rent"} onClick={() => up({ purpose: "rent", period: undefined } as never)} art="rent" title="إيجار" />
          <ChoiceTile compact radio active={draft.purpose === "buy"} onClick={() => up({ purpose: "buy" })} art="buy" title="شراء" />
        </TileGrid></div>
      </section>
      <section>
        <Label>الفئة</Label>
        <div role="radiogroup" aria-label="الفئة"><TileGrid>
          <ChoiceTile compact radio active={category === "سكني"} onClick={() => pickCategory("سكني")} art="residential" title="سكني" />
          <ChoiceTile compact radio active={category === "تجاري"} onClick={() => pickCategory("تجاري")} art="commercial" title="تجاري" />
        </TileGrid></div>
      </section>
      <section>
        <Label>نوع العقار</Label>
        <TileGrid cols={3}>
          {TYPES.map((t) => <ChoiceTile compact key={t.id} active={draft.type === t.id} art={typeArt(t.id)} title={t.label}
            onClick={() => up(conditionApplies(t.id) ? { type: t.id } : { type: t.id, condition: undefined } as never)} />)}
        </TileGrid>
      </section>
      <div className="safqa-collapse" data-open={askCondition}>
        <div>
          <Label>حالة العقار</Label>
          <div role="radiogroup" aria-label="حالة العقار"><TileGrid>
            <ChoiceTile compact radio active={draft.condition === "new"} onClick={() => up({ condition: "new" })} art="brandNew" title="جديد" />
            <ChoiceTile compact radio active={draft.condition === "used"} onClick={() => up({ condition: "used" })} art="used" title="مستعمل" />
          </TileGrid></div>
        </div>
      </div>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
    </WizardShell>
  );
}

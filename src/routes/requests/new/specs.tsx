import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Field } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { periodLabel } from "@/lib/format";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/specs")({ head: () => seo("الميزانية والمواصفات", "حدد نطاق السعر والمساحة."), component: Step });
function Step() {
  const { draft } = useApp();
  const [errs, setErrs] = useState<Record<string, string>>({});
  const up = (p: Partial<typeof draft>) => setState((s) => ({ draft: { ...s.draft, ...p } }));
  const n = (v: string) => (v === "" ? undefined : Number(v.replace(/\D/g, "")));
  const period = draft.purpose === "rent" ? "yearly" : "once";
  return (
    <WizardShell step={3} title="الميزانية والمواصفات" sub="حدد ميزانيتك والمساحة المطلوبة" back="/requests/new/location" next="/requests/new/review" nextLabel="مراجعة الطلب"
      onNext={() => {
        const e: Record<string, string> = {};
        if (!draft.min) e["min"] = "أدخل الحد الأدنى"; if (!draft.max) e["max"] = "أدخل الحد الأعلى";
        if (draft.min && draft.max && draft.min >= draft.max) e["max"] = "يجب أن يكون الحد الأعلى أكبر من الأدنى";
        if (draft.areaMin && draft.areaMax && draft.areaMin > draft.areaMax) e["areaMax"] = "المساحة القصوى أقل من الدنيا";
        setErrs(e); return Object.keys(e).length === 0;
      }}>
      <h3 className="font-semibold">الميزانية {period === "yearly" && <span className="text-sm text-muted-foreground">(ريال {periodLabel("yearly")})</span>}</h3>
      <div className="grid grid-cols-2 gap-3">
        <Field label="من" inputMode="numeric" value={draft.min ?? ""} error={errs["min"]} onChange={(e) => up({ min: n(e.target.value) } as never)} placeholder="25,000" />
        <Field label="إلى" inputMode="numeric" value={draft.max ?? ""} error={errs["max"]} onChange={(e) => up({ max: n(e.target.value) } as never)} placeholder="35,000" />
      </div>
      <h3 className="font-semibold">المساحة (م²)</h3>
      <div className="grid grid-cols-2 gap-3">
        <Field label="من" inputMode="numeric" value={draft.areaMin ?? ""} onChange={(e) => up({ areaMin: n(e.target.value) } as never)} placeholder="120" />
        <Field label="إلى" inputMode="numeric" value={draft.areaMax ?? ""} error={errs["areaMax"]} onChange={(e) => up({ areaMax: n(e.target.value) } as never)} placeholder="180" />
      </div>
    </WizardShell>
  );
}

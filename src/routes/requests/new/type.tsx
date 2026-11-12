import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Choice, Chip } from "@/components/safqa/ui";
import { WizardShell } from "@/components/safqa/wizard";
import { typeIcon } from "@/components/safqa/cards";
import { KeyRound, Landmark } from "lucide-react";
import { TYPES } from "@/lib/data";
import { seo } from "@/lib/seo";
import { setState, useApp } from "@/lib/store";

export const Route = createFileRoute("/requests/new/type")({ head: () => seo("الغرض ونوع العقار", "حدد إيجار أو شراء ونوع العقار."), component: Step });
function Step() {
  const { draft } = useApp();
  const [err, setErr] = useState("");
  const up = (p: Partial<typeof draft>) => setState((s) => ({ draft: { ...s.draft, ...p } }));
  return (
    <WizardShell step={1} title="ما الذي تبحث عنه؟" sub="حدد الغرض ونوع العقار" back="/home" next="/requests/new/location"
      onNext={() => { if (!draft.purpose || !draft.type) { setErr("اختر الغرض ونوع العقار للمتابعة"); return false; } return true; }}>
      <div role="radiogroup" aria-label="الغرض" className="grid grid-cols-2 gap-3">
        <Choice active={draft.purpose === "rent"} onClick={() => up({ purpose: "rent", period: undefined } as never)} icon={KeyRound} title="إيجار" />
        <Choice active={draft.purpose === "buy"} onClick={() => up({ purpose: "buy" })} icon={Landmark} title="شراء" />
      </div>
      <h3 className="pt-2 font-semibold">نوع العقار</h3>
      <div className="grid grid-cols-3 gap-3">
        {TYPES.map((t) => { const I = typeIcon(t.id); const a = draft.type === t.id; return (
          <button key={t.id} aria-pressed={a} onClick={() => up({ type: t.id })} className={`flex h-24 flex-col items-center justify-center gap-2 rounded-[18px] border bg-card ${a ? "border-gold bg-gold-soft ring-1 ring-gold" : ""}`}>
            <I className="size-7" strokeWidth={1.4} /><span className="text-sm font-medium">{t.label}</span></button>); })}
      </div>
      {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
      <div className="hidden"><Chip>x</Chip></div>
    </WizardShell>
  );
}

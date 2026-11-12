import { useNavigate } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Body, Btn, Footer, MobileFrame, Steps, TopBar } from "./ui";

export function WizardShell({ step, title, sub, back, next, nextLabel = "التالي", onNext, children }: { step: number; title: string; sub?: string; back: string; next?: string; nextLabel?: string; onNext?: () => boolean | void; children: ReactNode }) {
  const nav = useNavigate();
  return (
    <MobileFrame>
      <TopBar title="طلب عقار جديد" backTo={back} />
      <Steps step={step} />
      <div className="px-6 pb-4 pt-3"><h2 className="text-[22px] font-bold">{title}</h2>{sub && <p className="text-sm text-muted-foreground">{sub}</p>}</div>
      <Body>{children}</Body>
      <Footer>
        <Btn onClick={() => { if (onNext && onNext() === false) return; if (next) nav({ to: next }); }}>{nextLabel}</Btn>
        <p className="text-center text-xs text-muted-foreground">يُحفظ طلبك كمسودة تلقائيًا</p>
      </Footer>
    </MobileFrame>
  );
}
